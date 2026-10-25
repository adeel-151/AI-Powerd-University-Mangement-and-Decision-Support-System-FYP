const { StatusCodes } = require('http-status-codes');
const FeesService = require('./fees.service');

class FeesController {
  static async getMyFees(req, res, next) {
    try {
      const data = await FeesService.getMyFees(req.user);
      res.status(StatusCodes.OK).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getStudentFees(req, res, next) {
    try {
      const studentId = req.params.studentId || req.params.id;
      const data = await FeesService.getStudentFees(studentId, req.user);
      res.status(StatusCodes.OK).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  static async createInvoice(req, res, next) {
    try {
      const payload = {
        ...req.body,
        studentId: req.body.studentId || req.params.id || req.params.studentId,
      };
      const data = await FeesService.createInvoice(payload, req.user, req);
      res.status(StatusCodes.CREATED).json({
        success: true,
        message: 'Fee invoice generated successfully.',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  static async recordPayment(req, res, next) {
    try {
      const data = await FeesService.recordPayment(req.body, req.user, req);
      res.status(StatusCodes.CREATED).json({
        success: true,
        message: 'Payment recorded and invoice updated successfully.',
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateInvoice(req, res, next) {
    try {
      const data = await FeesService.updateInvoice(req.params.invoiceId || req.params.id, req.body, req.user, req);
      res.status(StatusCodes.OK).json({
        success: true,
        message: 'Fee invoice updated successfully.',
        data,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = FeesController;
