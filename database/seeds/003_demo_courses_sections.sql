-- ======================================================================
-- UNISMART AI — Database Seed Fixture
-- File: 003_demo_courses_sections.sql
-- Description: Course catalog and prerequisite dependency chains
-- ======================================================================

BEGIN;

-- Course Catalog
INSERT INTO courses (course_code, title, credit_hours, lecture_hours, lab_hours, department_id, description, syllabus) VALUES
('CS-101', 'Programming Fundamentals', 4, 3, 3, (SELECT id FROM departments WHERE code = 'CS'),
 'Introduction to procedural programming, data types, control flow, functions, arrays, and basic algorithmic problem solving.',
 'Week 1-4: Basic syntax and control structures. Week 5-8: Modular programming and functions. Week 9-12: Pointers and arrays. Week 13-16: File I/O.'),

('CS-102', 'Object-Oriented Programming', 4, 3, 3, (SELECT id FROM departments WHERE code = 'CS'),
 'Core principles of OOP including encapsulation, abstraction, inheritance, polymorphism, templates, and exception handling.',
 'Week 1-4: Classes and objects. Week 5-8: Inheritance and polymorphism. Week 9-12: Generic programming and templates. Week 13-16: Design patterns.'),

('CS-201', 'Data Structures & Algorithms', 4, 3, 3, (SELECT id FROM departments WHERE code = 'CS'),
 'Linear and non-linear data structures: stacks, queues, trees, graphs, hashing, and asymptotic computational analysis.',
 'Week 1-4: Asymptotic notations, stacks, queues. Week 5-8: Linked lists, binary search trees. Week 9-12: AVL trees, heaps. Week 13-16: Graphs and sorting algorithms.'),

('CS-202', 'Database Systems', 4, 3, 3, (SELECT id FROM departments WHERE code = 'CS'),
 'Relational model, SQL DDL/DML, Third Normal Form (3NF), relational algebra, transaction management, ACID properties, and indexing.',
 'Week 1-4: ER modeling and relational schema. Week 5-8: Advanced SQL queries and DDL. Week 9-12: Normalization (1NF, 2NF, 3NF, BCNF). Week 13-16: Indexing and transactions.'),

('SE-201', 'Software Engineering Concepts', 3, 3, 0, (SELECT id FROM departments WHERE code = 'SE'),
 'Software development lifecycle, Agile methodologies, requirements engineering, architectural design, verification, and validation.',
 'Week 1-4: SDLC and Agile Scrum. Week 5-8: SRS documentation and UML modeling. Week 9-12: Architecture patterns. Week 13-16: Quality assurance and testing.'),

('CS-301', 'Artificial Intelligence', 3, 3, 0, (SELECT id FROM departments WHERE code = 'CS'),
 'Search algorithms, heuristic search, knowledge representation, probabilistic reasoning, machine learning basics, and LLM foundations.',
 'Week 1-4: State space search and A*. Week 5-8: Adversarial search and CSPs. Week 9-12: Supervised learning. Week 13-16: Natural language processing and RAG.')
ON CONFLICT (course_code) DO NOTHING;

-- Course Prerequisites
INSERT INTO course_prerequisites (course_id, prerequisite_course_id) VALUES
((SELECT id FROM courses WHERE course_code = 'CS-102'), (SELECT id FROM courses WHERE course_code = 'CS-101')),
((SELECT id FROM courses WHERE course_code = 'CS-201'), (SELECT id FROM courses WHERE course_code = 'CS-102')),
((SELECT id FROM courses WHERE course_code = 'CS-202'), (SELECT id FROM courses WHERE course_code = 'CS-201')),
((SELECT id FROM courses WHERE course_code = 'CS-301'), (SELECT id FROM courses WHERE course_code = 'CS-201'))
ON CONFLICT DO NOTHING;

COMMIT;
