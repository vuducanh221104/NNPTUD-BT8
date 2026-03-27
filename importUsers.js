const mongoose = require('mongoose');
const ExcelJS = require('exceljs');
const bcrypt = require('bcrypt');
const userModel = require('./schemas/users');
const roleModel = require('./schemas/roles');
const { sendWelcomeMail } = require('./utils/senMailHandler');

const MONGO_URI = 'mongodb://localhost:27017/NNPTUD-C6';
const EXCEL_FILE = './user.xlsx';

function generatePassword(length = 16) {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    const randomValues = require('crypto').randomBytes(length);
    for (let i = 0; i < length; i++) {
        password += charset[randomValues[i] % charset.length];
    }
    return password;
}

function getCellValue(cell) {
    if (cell === null || cell === undefined) return null;
    if (typeof cell === 'string') return cell;
    if (typeof cell === 'object' && cell !== null) {
        return cell.result !== undefined ? cell.result : null;
    }
    return cell;
}

async function getOrCreateUserRole() {
    let role = await roleModel.findOne({ name: 'user', isDeleted: false });
    if (!role) {
        role = new roleModel({ name: 'user', description: 'Regular user role' });
        await role.save();
        console.log('Role "user" created:', role._id);
    } else {
        console.log('Role "user" found:', role._id);
    }
    return role._id;
}

async function importUsers() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(MONGO_URI);
        console.log('Connected to MongoDB\n');

        // Read Excel file
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(EXCEL_FILE);
        const sheet = workbook.worksheets[0];

        const users = [];
        sheet.eachRow((row, rowNum) => {
            if (rowNum === 1) return; // Skip header row
            // row.values is 0-indexed: values[2]=col B(username), values[3]=col C(email)
            const username = getCellValue(row.values[1]);
            const email = getCellValue(row.values[2]);
            if (username && email) {
                users.push({ username, email });
            }
        });

        console.log(`Found ${users.length} users in Excel file\n`);

        // Get or create "user" role
        const userRoleId = await getOrCreateUserRole();

        const results = {
            success: [],
            skipped: [],
            failed: []
        };

        for (const user of users) {
            try {
                // Check if user already exists
                const existingUser = await userModel.findOne({
                    $or: [{ username: user.username }, { email: user.email }],
                    isDeleted: false
                });

                if (existingUser) {
                    console.log(`SKIP: ${user.username} (${user.email}) - already exists`);
                    results.skipped.push({ username: user.username, email: user.email, reason: 'Already exists' });
                    continue;
                }

                // Generate random password (16 characters)
                const plainPassword = generatePassword(16);

                // Hash password
                const salt = bcrypt.genSaltSync(10);
                const hashedPassword = bcrypt.hashSync(plainPassword, salt);

                // Create user
                const newUser = new userModel({
                    username: user.username,
                    email: user.email,
                    password: hashedPassword,
                    role: userRoleId,
                    status: true,
                    fullName: '',
                    avatarUrl: 'https://i.sstatic.net/l60Hf.png',
                    loginCount: 0
                });

                await newUser.save();
                console.log(`CREATE: ${user.username} (${user.email}) - password: ${plainPassword}`);

                // Send email with password
                try {
                    await sendWelcomeMail(user.email, user.username, plainPassword);
                    console.log(`  EMAIL SENT: to ${user.email}`);
                } catch (emailError) {
                    console.log(`  EMAIL FAILED: ${emailError.message}`);
                }

                results.success.push({
                    username: user.username,
                    email: user.email,
                    plainPassword
                });

            } catch (err) {
                console.log(`ERROR: ${user.username} - ${err.message}`);
                results.failed.push({ username: user.username, email: user.email, error: err.message });
            }
        }

        console.log('\n========== IMPORT SUMMARY ==========');
        console.log(`Total in Excel: ${users.length}`);
        console.log(`Created:       ${results.success.length}`);
        console.log(`Skipped:       ${results.skipped.length}`);
        console.log(`Failed:        ${results.failed.length}`);
        console.log('=====================================\n');

        if (results.skipped.length > 0) {
            console.log('Skipped users:');
            results.skipped.forEach(u => console.log(`  - ${u.username} (${u.email})`));
        }

        if (results.failed.length > 0) {
            console.log('Failed users:');
            results.failed.forEach(u => console.log(`  - ${u.username} (${u.email}): ${u.error}`));
        }

        console.log('\nPlain passwords for successful imports (save these!):');
        results.success.forEach(u => {
            console.log(`  ${u.username} | ${u.email} | ${u.plainPassword}`);
        });

    } catch (err) {
        console.error('Fatal error:', err.message);
    } finally {
        await mongoose.disconnect();
        console.log('\nDisconnected from MongoDB');
    }
}

importUsers();
