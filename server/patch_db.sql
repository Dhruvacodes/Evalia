
UPDATE STUDENT SET password_hash = '$2a$10$cOtUP7QtiySR5eOtmk1YsurNiweMd0i/2hLYFuYfrz1Hd1S/.vfM6' WHERE email = 'alice@cse.edu';
UPDATE STUDENT SET password_hash = '$2a$10$cOtUP7QtiySR5eOtmk1YsurNiweMd0i/2hLYFuYfrz1Hd1S/.vfM6' WHERE email = 'bob@cse.edu';
UPDATE ADMIN SET password_hash = '$2a$10$DyzYCLbqIAjnZSq6koFY2ONxSFf3VZN8nqbgHQlNLPcQgbJ/1lYQS' WHERE username = 'superadmin';
COMMIT;
EXIT;
