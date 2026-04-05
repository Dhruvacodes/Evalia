const b = require('bcrypt');
console.log('STUDENT:', b.hashSync('Student@123', 10));
console.log('ADMIN:', b.hashSync('Admin@123', 10));
