const multer = require('multer');
const path = require('path'); // Node.js built-in module for path manipulation

// Define storage for uploaded files
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Define the directory where files will be saved.
        // '__dirname' is the current directory (middleware), '..' goes up one level (backend),
        // then 'uploads' and 'supplier_payments' are the subdirectories.
        const uploadDir = path.join(__dirname, '..', 'uploads', 'supplier_payments');

        // You must ensure this directory exists before Multer tries to save files there.
        // A common practice is to create it at server startup or ensure it exists beforehand.
        // For simplicity here, we assume it's created manually or by a setup script.
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Generate a unique filename to prevent overwrites:
        // fieldname (e.g., 'attachments') - timestamp . original_extension
        cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
    }
});

// File filter to allow only specific file types (as specified in your frontend)
const fileFilter = (req, file, cb) => {
    // Regular expression to test against file extension and MIME type
    const allowedFileTypes = /jpeg|jpg|png|pdf|doc|docx/;
    const extname = allowedFileTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedFileTypes.test(file.mimetype);

    if (extname && mimetype) {
        cb(null, true); // Accept file
    } else {
        // Reject file with an error message
        cb(new Error('Only .pdf, .jpg, .jpeg, .png, .doc, .docx files are allowed!'), false);
    }
};

// Configure Multer upload instance
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 1024 * 1024 * 50 // 50 MB file size limit (5 * 1024 * 1024 bytes)
    },
    fileFilter: fileFilter
});

module.exports = upload;