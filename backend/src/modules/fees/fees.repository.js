const { query } = require('../../database/pool');

class FeesRepository {
  static async getStudentFeeSummary(studentId) {
    const sql = `
      SELECT 
        COALESCE(SUM(total_amount), 0)::numeric(12,2) AS "totalBilled",
        COALESCE(SUM(scholarship_amount), 0)::numeric(12,2) AS "totalScholarships",
        COALESCE(SUM(payable_amount), 0)::numeric(12,2) AS "totalPayable",
        COALESCE(SUM(amount_paid), 0)::numeric(12,2) AS "totalPaid",
        COALESCE(SUM(balance_amount), 0)::numeric(12,2) AS "totalBalance",
        COUNT(id)::int AS "invoicesCount",
        COUNT(id) FILTER (WHERE status = 'paid')::int AS "paidCount",
        COUNT(id) FILTER (WHERE status = 'unpaid')::int AS "unpaidCount",
        COUNT(id) FILTER (WHERE status = 'partial')::int AS "partialCount"
      FROM fee_invoices
      WHERE student_id = $1
    `;
    const result = await query(sql, [studentId]);
    return result.rows[0] || {
      totalBilled: 0,
      totalScholarships: 0,
      totalPayable: 0,
      totalPaid: 0,
      totalBalance: 0,
      invoicesCount: 0,
      paidCount: 0,
      unpaidCount: 0,
      partialCount: 0,
    };
  }

  static async getStudentInvoices(studentId) {
    const sql = `
      SELECT 
        fi.id,
        fi.invoice_number AS "invoiceNumber",
        fi.student_id AS "studentId",
        fi.session_id AS "sessionId",
        ses.name AS "sessionName",
        ses.code AS "sessionCode",
        fi.issue_date AS "issueDate",
        fi.due_date AS "dueDate",
        fi.total_amount AS "totalAmount",
        fi.scholarship_amount AS "scholarshipAmount",
        fi.payable_amount AS "payableAmount",
        fi.amount_paid AS "amountPaid",
        fi.balance_amount AS "balanceAmount",
        fi.status,
        fi.currency,
        fi.created_at AS "createdAt",
        COALESCE(
          json_agg(
            json_build_object(
              'paymentId', fp.id,
              'receiptNumber', fp.receipt_number,
              'paymentDate', fp.payment_date,
              'amount', fp.amount,
              'paymentMethod', fp.payment_method,
              'transactionReference', fp.transaction_reference,
              'createdAt', fp.created_at
            ) ORDER BY fp.payment_date DESC
          ) FILTER (WHERE fp.id IS NOT NULL),
          '[]'
        ) AS payments
      FROM fee_invoices fi
      JOIN academic_sessions ses ON ses.id = fi.session_id
      LEFT JOIN fee_payments fp ON fp.invoice_id = fi.id
      WHERE fi.student_id = $1
      GROUP BY fi.id, ses.name, ses.code
      ORDER BY fi.due_date DESC, fi.id DESC
    `;
    const result = await query(sql, [studentId]);
    return result.rows;
  }

  static async findInvoiceById(invoiceId, client) {
    const sql = `
      SELECT 
        fi.id,
        fi.invoice_number AS "invoiceNumber",
        fi.student_id AS "studentId",
        fi.session_id AS "sessionId",
        ses.name AS "sessionName",
        ses.code AS "sessionCode",
        fi.issue_date AS "issueDate",
        fi.due_date AS "dueDate",
        fi.total_amount AS "totalAmount",
        fi.scholarship_amount AS "scholarshipAmount",
        fi.payable_amount AS "payableAmount",
        fi.amount_paid AS "amountPaid",
        fi.balance_amount AS "balanceAmount",
        fi.status,
        fi.currency,
        fi.created_at AS "createdAt",
        s.roll_number AS "rollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        u.email AS "studentEmail"
      FROM fee_invoices fi
      JOIN students s ON s.id = fi.student_id
      JOIN users u ON u.id = s.user_id
      JOIN academic_sessions ses ON ses.id = fi.session_id
      WHERE fi.id = $1
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [invoiceId]);
    return result.rows[0] || null;
  }

  static async createInvoice(
    { studentId, sessionId, invoiceNumber, issueDate, dueDate, totalAmount, scholarshipAmount, payableAmount, balanceAmount, currency },
    client
  ) {
    const sql = `
      INSERT INTO fee_invoices (
        invoice_number, student_id, session_id, issue_date, due_date,
        total_amount, scholarship_amount, payable_amount, amount_paid,
        balance_amount, status, currency
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0, $9, 'unpaid', $10)
      RETURNING 
        id, invoice_number AS "invoiceNumber", student_id AS "studentId",
        session_id AS "sessionId", issue_date AS "issueDate", due_date AS "dueDate",
        total_amount AS "totalAmount", scholarship_amount AS "scholarshipAmount",
        payable_amount AS "payableAmount", amount_paid AS "amountPaid",
        balance_amount AS "balanceAmount", status, currency, created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      invoiceNumber,
      studentId,
      sessionId,
      issueDate,
      dueDate,
      totalAmount,
      scholarshipAmount || 0,
      payableAmount,
      balanceAmount,
      currency || 'PKR',
    ]);
    return result.rows[0];
  }

  static async recordPayment(
    { invoiceId, amount, paymentMethod, transactionReference, receiptNumber, paymentDate },
    client
  ) {
    const paymentSql = `
      INSERT INTO fee_payments (
        invoice_id, receipt_number, payment_date, amount, payment_method, transaction_reference
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING 
        id, invoice_id AS "invoiceId", receipt_number AS "receiptNumber",
        payment_date AS "paymentDate", amount, payment_method AS "paymentMethod",
        transaction_reference AS "transactionReference", created_at AS "createdAt"
    `;

    const executeQuery = client ? client.query.bind(client) : query;
    const paymentResult = await executeQuery(paymentSql, [
      invoiceId,
      receiptNumber,
      paymentDate || new Date().toISOString().split('T')[0],
      amount,
      paymentMethod,
      transactionReference,
    ]);

    // Recalculate invoice amount_paid, balance_amount, status
    const updateInvoiceSql = `
      UPDATE fee_invoices
      SET 
        amount_paid = amount_paid + $2,
        balance_amount = GREATEST(0, payable_amount - (amount_paid + $2)),
        status = CASE 
          WHEN (payable_amount - (amount_paid + $2)) <= 0 THEN 'paid'
          ELSE 'partial'
        END,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING 
        id, invoice_number AS "invoiceNumber", payable_amount AS "payableAmount",
        amount_paid AS "amountPaid", balance_amount AS "balanceAmount", status
    `;
    const invoiceResult = await executeQuery(updateInvoiceSql, [invoiceId, amount]);

    return {
      payment: paymentResult.rows[0],
      invoice: invoiceResult.rows[0],
    };
  }

  static async updateInvoice(invoiceId, { scholarshipAmount, dueDate, status }, client) {
    const setClauses = [];
    const params = [invoiceId];
    let index = 2;

    if (scholarshipAmount !== undefined) {
      setClauses.push(`scholarship_amount = $${index++}`);
      params.push(scholarshipAmount);
      // recalculate payable_amount and balance_amount
      setClauses.push(`payable_amount = GREATEST(0, total_amount - $${index - 1})`);
      setClauses.push(`balance_amount = GREATEST(0, (total_amount - $${index - 1}) - amount_paid)`);
      setClauses.push(`status = CASE 
        WHEN (GREATEST(0, (total_amount - $${index - 1}) - amount_paid)) <= 0 THEN 'paid'
        WHEN amount_paid > 0 THEN 'partial'
        ELSE 'unpaid'
      END`);
    }

    if (dueDate !== undefined) {
      setClauses.push(`due_date = $${index++}`);
      params.push(dueDate);
    }

    if (status !== undefined) {
      setClauses.push(`status = $${index++}`);
      params.push(status);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE fee_invoices
      SET ${setClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING 
        id, invoice_number AS "invoiceNumber", student_id AS "studentId",
        session_id AS "sessionId", issue_date AS "issueDate", due_date AS "dueDate",
        total_amount AS "totalAmount", scholarship_amount AS "scholarshipAmount",
        payable_amount AS "payableAmount", amount_paid AS "amountPaid",
        balance_amount AS "balanceAmount", status, currency, updated_at AS "updatedAt"
    `;

    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }
}

module.exports = FeesRepository;
