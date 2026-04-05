-- ============================================================
-- IAAPAS SEED DATA — Execute in Oracle SQL Developer or SQLcl
-- Run AFTER schema.sql, triggers.sql, procedures.sql, views.sql
-- ============================================================

-- Clean up existing data (safe re-run)
DELETE FROM ATTEMPT_LOG;
DELETE FROM PRACTICE_SESSION;
DELETE FROM DAILY_ATTEMPT_LOG;
DELETE FROM PERFORMANCE_METRICS;
DELETE FROM QUESTION_BANK;
DELETE FROM TOPIC;
DELETE FROM SUBJECT;
DELETE FROM STUDENT;
DELETE FROM ADMIN;
DELETE FROM ACADEMIC_YEAR;
DELETE FROM BRANCH;
COMMIT;

-- ============================================================
-- BRANCHES
-- ============================================================
INSERT INTO BRANCH (branch_id, branch_code, branch_name, description, is_active)
VALUES (1, 'CSE', 'Computer Science and Engineering', 'Core CS branch', 1);

INSERT INTO BRANCH (branch_id, branch_code, branch_name, description, is_active)
VALUES (2, 'IT', 'Information Technology', 'IT branch', 1);

INSERT INTO BRANCH (branch_id, branch_code, branch_name, description, is_active)
VALUES (3, 'ECE', 'Electronics and Communication', 'ECE branch', 1);

INSERT INTO BRANCH (branch_id, branch_code, branch_name, description, is_active)
VALUES (4, 'EEE', 'Electrical and Electronics', 'EEE branch', 1);

INSERT INTO BRANCH (branch_id, branch_code, branch_name, description, is_active)
VALUES (5, 'ME', 'Mechanical Engineering', 'Mech branch', 1);

-- ============================================================
-- ACADEMIC YEARS
-- ============================================================
INSERT INTO ACADEMIC_YEAR (year_id, year_label, semester, start_date, end_date, is_current)
VALUES (1, '2024-25', 1, DATE '2024-07-01', DATE '2024-12-31', 1);

INSERT INTO ACADEMIC_YEAR (year_id, year_label, semester, start_date, end_date, is_current)
VALUES (2, '2024-25', 2, DATE '2025-01-01', DATE '2025-06-30', 0);

-- ============================================================
-- ADMIN USER
-- Password: Admin@123
-- Hash generated with bcrypt 12 rounds
-- ============================================================
INSERT INTO ADMIN (admin_id, username, email, full_name, password_hash, role, is_active)
VALUES (
  1,
  'superadmin',
  'admin@iaapas.edu',
  'Super Administrator',
  '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMqJqhCanZjMXJF9E1F9jlO0j.',
  'SUPER_ADMIN',
  1
);

-- ============================================================
-- STUDENT USER
-- Password: Student@123
-- ============================================================
INSERT INTO STUDENT (
  student_id, roll_number, email, full_name, password_hash,
  branch_id, year_id, phone, gender,
  total_xp, streak_days, is_active
) VALUES (
  1,
  'CSE2024001',
  'alice@cse.edu',
  'Alice Johnson',
  '$2b$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC3u1LF6Xy8oSG3E3Vc.',
  1, 1, '9876543210', 'FEMALE',
  0, 0, 1
);

INSERT INTO STUDENT (
  student_id, roll_number, email, full_name, password_hash,
  branch_id, year_id, phone, gender,
  total_xp, streak_days, is_active
) VALUES (
  2,
  'CSE2024002',
  'bob@cse.edu',
  'Bob Smith',
  '$2b$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC3u1LF6Xy8oSG3E3Vc.',
  1, 1, '9876543211', 'MALE',
  150, 3, 1
);

-- ============================================================
-- SUBJECTS (CSE branch, year 1)
-- ============================================================
INSERT INTO SUBJECT (subject_id, subject_code, subject_name, branch_id, year_id, credits, is_active)
VALUES (1, 'CS101', 'Data Structures', 1, 1, 4, 1);

INSERT INTO SUBJECT (subject_id, subject_code, subject_name, branch_id, year_id, credits, is_active)
VALUES (2, 'CS102', 'Database Management Systems', 1, 1, 4, 1);

INSERT INTO SUBJECT (subject_id, subject_code, subject_name, branch_id, year_id, credits, is_active)
VALUES (3, 'CS103', 'Operating Systems', 1, 1, 4, 1);

-- ============================================================
-- TOPICS — Data Structures (subject_id = 1)
-- ============================================================
INSERT INTO TOPIC (topic_id, topic_name, subject_id, weightage, order_sequence, is_active)
VALUES (1, 'Arrays', 1, 1.0, 1, 1);

INSERT INTO TOPIC (topic_id, topic_name, subject_id, weightage, order_sequence, is_active)
VALUES (2, 'Linked Lists', 1, 1.0, 2, 1);

INSERT INTO TOPIC (topic_id, topic_name, subject_id, weightage, order_sequence, is_active)
VALUES (3, 'Stacks', 1, 1.0, 3, 1);

INSERT INTO TOPIC (topic_id, topic_name, subject_id, weightage, order_sequence, is_active)
VALUES (4, 'Queues', 1, 1.0, 4, 1);

INSERT INTO TOPIC (topic_id, topic_name, subject_id, weightage, order_sequence, is_active)
VALUES (5, 'Binary Trees', 1, 1.2, 5, 1);

-- TOPICS — DBMS (subject_id = 2)
INSERT INTO TOPIC (topic_id, topic_name, subject_id, weightage, order_sequence, is_active)
VALUES (6, 'ER Model', 2, 1.0, 1, 1);

INSERT INTO TOPIC (topic_id, topic_name, subject_id, weightage, order_sequence, is_active)
VALUES (7, 'Normalization', 2, 1.0, 2, 1);

INSERT INTO TOPIC (topic_id, topic_name, subject_id, weightage, order_sequence, is_active)
VALUES (8, 'SQL Queries', 2, 1.0, 3, 1);

-- TOPICS — Operating Systems (subject_id = 3)
INSERT INTO TOPIC (topic_id, topic_name, subject_id, weightage, order_sequence, is_active)
VALUES (9, 'Process Management', 3, 1.0, 1, 1);

INSERT INTO TOPIC (topic_id, topic_name, subject_id, weightage, order_sequence, is_active)
VALUES (10, 'Memory Management', 3, 1.0, 2, 1);

-- ============================================================
-- QUESTIONS — Arrays (topic_id = 1) — 8 questions
-- ============================================================
INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (1, 1, 'What is the index of the first element in an array?', '0', '1', '-1', 'Depends on language', 'A', 1, 'Arrays use zero-based indexing in most languages like C, Java, Python.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (2, 1, 'What is the time complexity of accessing an element in an array by index?', 'O(n)', 'O(log n)', 'O(1)', 'O(n^2)', 'C', 1, 'Array access by index is O(1) — constant time, regardless of size.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (3, 1, 'Which of the following is a disadvantage of an array?', 'Fast access', 'Fixed size', 'Simple syntax', 'Contiguous memory', 'B', 2, 'Arrays have fixed size — you cannot dynamically grow them in languages like C.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (4, 1, 'What is the time complexity of inserting an element at the beginning of an array?', 'O(1)', 'O(log n)', 'O(n)', 'O(n^2)', 'C', 2, 'Inserting at the beginning requires shifting all elements — O(n).', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (5, 1, 'Which sorting algorithm works best when the array is nearly sorted?', 'Quick Sort', 'Merge Sort', 'Insertion Sort', 'Heap Sort', 'C', 3, 'Insertion Sort is O(n) for nearly sorted arrays due to minimal swaps needed.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (6, 1, 'What is the space complexity of Merge Sort on an array of n elements?', 'O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'C', 3, 'Merge Sort requires O(n) auxiliary space for the temporary arrays during merging.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (7, 1, 'In a 2D array of size m×n stored in row-major order, what is the address of element [i][j]?', 'Base + (i*n + j)*size', 'Base + (j*m + i)*size', 'Base + i + j', 'Base + i*j*size', 'A', 4, 'Row-major: element [i][j] is at Base + (i*n + j) * element_size.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (8, 1, 'What is the worst-case time complexity of Quick Sort on an already sorted array?', 'O(n log n)', 'O(n)', 'O(n^2)', 'O(log n)', 'C', 4, 'Quick Sort degrades to O(n^2) on sorted arrays when pivot is always first/last element.', 0, 0, 1);

-- ============================================================
-- QUESTIONS — Linked Lists (topic_id = 2) — 6 questions
-- ============================================================
INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (9, 2, 'What is the time complexity of searching in a singly linked list?', 'O(1)', 'O(log n)', 'O(n)', 'O(n^2)', 'C', 2, 'Searching in a linked list requires traversal from head — O(n) worst case.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (10, 2, 'Which node in a singly linked list has its next pointer set to NULL?', 'Head', 'Middle', 'Tail', 'All nodes', 'C', 1, 'The tail (last node) of a linked list points to NULL.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (11, 2, 'What advantage does a doubly linked list have over a singly linked list?', 'Less memory', 'Faster search', 'Bidirectional traversal', 'Simpler code', 'C', 2, 'Doubly linked lists have prev and next pointers enabling traversal in both directions.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (12, 2, 'What is the time complexity of inserting at the head of a linked list?', 'O(n)', 'O(1)', 'O(log n)', 'O(n^2)', 'B', 1, 'Inserting at head requires only pointer manipulation — O(1).', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (13, 2, 'How do you detect a cycle in a linked list efficiently?', 'Count nodes', 'Floyd Cycle Detection', 'Hash all nodes', 'Reverse the list', 'B', 3, 'Floyd''s algorithm uses two pointers (slow/fast) to detect cycles in O(n) time with O(1) space.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (14, 2, 'What is the memory overhead of a doubly linked list compared to an array?', 'Same', 'One extra pointer per node', 'Two extra pointers per node', 'No extra memory', 'C', 3, 'Each node in a DLL stores value + prev pointer + next pointer = two extra pointers vs array element.', 0, 0, 1);

-- ============================================================
-- QUESTIONS — Stacks (topic_id = 3) — 6 questions
-- ============================================================
INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (15, 3, 'Which principle does a Stack follow?', 'FIFO', 'LIFO', 'Random Order', 'Priority Order', 'B', 1, 'Stack follows Last-In First-Out (LIFO) — the last pushed element is popped first.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (16, 3, 'What is the time complexity of push and pop operations in a stack?', 'O(n)', 'O(log n)', 'O(1)', 'O(n^2)', 'C', 1, 'Push and pop in a stack are O(1) — constant time operations.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (17, 3, 'Which application commonly uses a stack?', 'CPU Scheduling', 'Function call management', 'Shortest path finding', 'Caching', 'B', 2, 'The call stack manages function calls and returns using LIFO principle.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (18, 3, 'What happens when you pop from an empty stack?', 'Returns 0', 'Returns null', 'Stack Underflow', 'Stack Overflow', 'C', 2, 'Popping from an empty stack causes Stack Underflow — an error condition.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (19, 3, 'In which algorithm is a stack used to convert infix to postfix expression?', 'Prim''s', 'Dijkstra''s', 'Shunting-yard', 'Kruskal''s', 'C', 3, 'Shunting-yard algorithm by Dijkstra uses a stack to convert infix expressions to postfix.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (20, 3, 'What is the minimum number of stacks needed to implement a queue?', '1', '2', '3', '4', 'B', 3, 'A queue can be implemented using 2 stacks — one for enqueue, one for dequeue.', 0, 0, 1);

-- ============================================================
-- QUESTIONS — Queues (topic_id = 4) — 5 questions
-- ============================================================
INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (21, 4, 'Which principle does a Queue follow?', 'LIFO', 'FIFO', 'Random', 'Priority', 'B', 1, 'Queue follows First-In First-Out (FIFO) — earliest enqueued element is dequeued first.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (22, 4, 'Which end of a queue is used for insertion?', 'Front', 'Rear', 'Both ends', 'Middle', 'B', 1, 'Elements are inserted at the rear (back) of the queue.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (23, 4, 'What is a circular queue?', 'Queue with circular nodes', 'Queue where rear wraps to front', 'Double-ended queue', 'Queue with priority', 'B', 2, 'Circular queue connects rear back to front to reuse empty spaces — avoids wasted space.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (24, 4, 'What is the time complexity of enqueue and dequeue in a queue?', 'O(n)', 'O(n log n)', 'O(1)', 'O(log n)', 'C', 1, 'Enqueue and dequeue are O(1) operations in a properly implemented queue.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (25, 4, 'Which data structure is used in BFS traversal of a graph?', 'Stack', 'Queue', 'Heap', 'Array', 'B', 2, 'BFS uses a queue to process nodes level by level.', 0, 0, 1);

-- ============================================================
-- QUESTIONS — Binary Trees (topic_id = 5) — 5 questions
-- ============================================================
INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (26, 5, 'What is the maximum number of nodes at level L of a binary tree?', 'L', '2L', '2^L', 'L^2', 'C', 2, 'Level L (root = level 0) can have at most 2^L nodes.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (27, 5, 'Which traversal gives sorted output for a Binary Search Tree?', 'Preorder', 'Postorder', 'Inorder', 'Level order', 'C', 2, 'Inorder traversal of BST (Left, Root, Right) gives elements in sorted ascending order.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (28, 5, 'What is the height of a balanced BST with n nodes?', 'O(n)', 'O(log n)', 'O(n^2)', 'O(1)', 'B', 3, 'A balanced BST has height O(log n) ensuring efficient search, insert, delete.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (29, 5, 'Which traversal is used to delete a tree?', 'Preorder', 'Inorder', 'Postorder', 'Level order', 'C', 3, 'Postorder (Left, Right, Root) is used to delete a tree — children before parent.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (30, 5, 'In a full binary tree with n leaves, how many internal nodes are there?', 'n', 'n-1', 'n+1', '2n', 'B', 4, 'A full binary tree with n leaves has exactly n-1 internal nodes.', 0, 0, 1);

-- ============================================================
-- QUESTIONS — ER Model (topic_id = 6) — 5 questions
-- ============================================================
INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (31, 6, 'What does ER stand for in ER Diagram?', 'Entity Relationship', 'Element Record', 'Entity Record', 'Event Relationship', 'A', 1, 'ER stands for Entity-Relationship — a conceptual data modeling technique.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (32, 6, 'Which shape represents a relationship in an ER diagram?', 'Rectangle', 'Oval', 'Diamond', 'Triangle', 'C', 1, 'Diamonds represent relationships, rectangles represent entities, ovals represent attributes.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (33, 6, 'What is a weak entity?', 'Entity with few attributes', 'Entity without a primary key of its own', 'Entity with multiple keys', 'Entity with NULL values', 'B', 2, 'A weak entity depends on a strong entity for its identification and lacks its own primary key.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (34, 6, 'What is a composite attribute?', 'Attribute with null values', 'Attribute that can be divided into sub-attributes', 'Multivalued attribute', 'Derived attribute', 'B', 2, 'A composite attribute can be broken into smaller sub-attributes, e.g., Name → First, Last.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (35, 6, 'What cardinality ratio means one entity is related to many?', '1:1', '1:N', 'N:M', 'N:1', 'B', 2, '1:N (one-to-many) means one instance of entity A can relate to many instances of entity B.', 0, 0, 1);

-- ============================================================
-- QUESTIONS — Normalization (topic_id = 7) — 5 questions
-- ============================================================
INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (36, 7, 'Which normal form eliminates partial dependencies?', '1NF', '2NF', '3NF', 'BCNF', 'B', 2, '2NF eliminates partial dependencies — every non-key attribute depends on the FULL primary key.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (37, 7, 'A table is in 1NF if:', 'It has no duplicate rows', 'All attributes are atomic', 'No partial dependencies', 'No transitive dependencies', 'B', 1, '1NF requires all column values to be atomic (indivisible) — no repeating groups.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (38, 7, 'Which normal form removes transitive dependencies?', '1NF', '2NF', '3NF', '4NF', 'C', 2, '3NF removes transitive dependencies — non-key attributes must not depend on other non-key attributes.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (39, 7, 'BCNF is stricter than which normal form?', '1NF', '2NF', '3NF', '4NF', 'C', 3, 'BCNF (Boyce-Codd Normal Form) is a stronger version of 3NF — every determinant must be a candidate key.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (40, 7, 'What is a functional dependency A → B?', 'A determines B', 'B determines A', 'A and B are independent', 'A and B are equal', 'A', 2, 'A → B means the value of A uniquely determines the value of B.', 0, 0, 1);

-- ============================================================
-- QUESTIONS — SQL Queries (topic_id = 8) — 5 questions
-- ============================================================
INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (41, 8, 'Which SQL keyword retrieves unique values?', 'UNIQUE', 'DISTINCT', 'ONLY', 'FILTER', 'B', 1, 'SELECT DISTINCT eliminates duplicate rows from the result set.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (42, 8, 'Which clause is used to filter grouped data?', 'WHERE', 'HAVING', 'FILTER', 'GROUP BY', 'B', 2, 'HAVING filters groups after GROUP BY — WHERE filters individual rows before grouping.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (43, 8, 'What does LEFT JOIN return?', 'Only matching rows', 'All rows from left + matching from right', 'All rows from both tables', 'Only non-matching rows', 'B', 2, 'LEFT JOIN returns all rows from the left table and matched rows from the right (NULL for no match).', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (44, 8, 'Which aggregate function returns the number of rows?', 'SUM', 'AVG', 'COUNT', 'MAX', 'C', 1, 'COUNT(*) returns the number of rows in a group or table.', 0, 0, 1);

INSERT INTO QUESTION_BANK (question_id, topic_id, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty_level, explanation, times_attempted, times_correct, is_active)
VALUES (45, 8, 'What is the difference between DELETE and TRUNCATE?', 'No difference', 'DELETE is DDL, TRUNCATE is DML', 'DELETE can have WHERE clause, TRUNCATE cannot', 'TRUNCATE logs each row deletion', 'C', 3, 'DELETE is DML and can filter rows; TRUNCATE is DDL, removes all rows and cannot be rolled back in most DBs.', 0, 0, 1);

-- ============================================================
-- SYNC SEQUENCES — CRITICAL: Must run after manual ID inserts
-- Without this, SEQ_*.NEXTVAL will return 1 and collide with seeded data
-- ============================================================

-- Advance sequences past the highest manually inserted ID
DECLARE
  v_dummy NUMBER;
BEGIN
  -- BRANCH: highest id = 5
  FOR i IN 1..5 LOOP SELECT SEQ_BRANCH.NEXTVAL INTO v_dummy FROM DUAL; END LOOP;

  -- ACADEMIC_YEAR: highest id = 2
  FOR i IN 1..2 LOOP SELECT SEQ_ACADEMIC_YEAR.NEXTVAL INTO v_dummy FROM DUAL; END LOOP;

  -- ADMIN: highest id = 1
  FOR i IN 1..1 LOOP SELECT SEQ_ADMIN.NEXTVAL INTO v_dummy FROM DUAL; END LOOP;

  -- STUDENT: highest id = 2
  FOR i IN 1..2 LOOP SELECT SEQ_STUDENT.NEXTVAL INTO v_dummy FROM DUAL; END LOOP;

  -- SUBJECT: highest id = 3
  FOR i IN 1..3 LOOP SELECT SEQ_SUBJECT.NEXTVAL INTO v_dummy FROM DUAL; END LOOP;

  -- TOPIC: highest id = 10
  FOR i IN 1..10 LOOP SELECT SEQ_TOPIC.NEXTVAL INTO v_dummy FROM DUAL; END LOOP;

  -- QUESTION_BANK: highest id = 45
  FOR i IN 1..45 LOOP SELECT SEQ_QUESTION.NEXTVAL INTO v_dummy FROM DUAL; END LOOP;

  DBMS_OUTPUT.PUT_LINE('Sequences synced successfully.');
END;
/

COMMIT;

SELECT 'Seed complete. Branches: ' || COUNT(*) FROM BRANCH UNION ALL
SELECT 'Students: ' || COUNT(*) FROM STUDENT UNION ALL
SELECT 'Admins: ' || COUNT(*) FROM ADMIN UNION ALL
SELECT 'Subjects: ' || COUNT(*) FROM SUBJECT UNION ALL
SELECT 'Topics: ' || COUNT(*) FROM TOPIC UNION ALL
SELECT 'Questions: ' || COUNT(*) FROM QUESTION_BANK;
