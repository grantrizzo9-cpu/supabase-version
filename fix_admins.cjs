const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

content = content.replace(/const adminEmail = process\.env\.ADMIN_EMAIL \|\| 'admin@rizzosai\.com';\s+if \(!userDoc\.exists \|\| \(userData\?\.email !== adminEmail && !userData\?\.isAdmin\)\)/g, 
  "const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];\n      if (!userDoc.exists || (!adminEmails.includes(userData?.email) && !userData?.isAdmin))");

content = content.replace(/const adminEmail = process\.env\.ADMIN_EMAIL \|\| 'admin@rizzosai\.com';\s+if \(!adminDoc\.exists \|\| \(adminData\?\.email !== adminEmail && !adminData\?\.isAdmin\)\)/g, 
  "const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];\n      if (!adminDoc.exists || (!adminEmails.includes(adminData?.email) && !adminData?.isAdmin))");

content = content.replace(/if \(!userData \|\| \(!userData\.isAdmin && userData\.email !== \(process\.env\.ADMIN_EMAIL \|\| 'admin@rizzosai\.com'\)\)\)/g,
  "const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];\n      if (!userData || (!userData.isAdmin && !adminEmails.includes(userData.email)))");

content = content.replace(/const isAdmin = userData\.email === \(process\.env\.ADMIN_EMAIL \|\| 'admin@rizzosai\.com'\);/g,
  "const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];\n      const isAdmin = adminEmails.includes(userData.email);");

content = content.replace(/if \(userEmail !== \(process\.env\.ADMIN_EMAIL \|\| 'admin@rizzosai\.com'\)\)/g,
  "const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];\n    if (!adminEmails.includes(userEmail))");

content = content.replace(/const isAdmin = userData\?\.isAdmin \|\| userData\?\.email === \(process\.env\.ADMIN_EMAIL \|\| 'admin@rizzosai\.com'\);/g,
  "const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];\n      const isAdmin = userData?.isAdmin || adminEmails.includes(userData?.email);");

fs.writeFileSync('server.ts', content);
