# Excel Format Dummy Data Upload Guide

## Overview
Dummy data upload feature ab **Excel format** support karta hai. JSON ki jagh ab Excel (.xlsx/.xls) files upload kar sakte ho.

## Changes Made

### 1. Frontend (React Component)
**File**: `client/src/components/DummyDataUpload.jsx`

**Changes**:
- Added `xlsx` library import
- Changed file input to accept `.xlsx` and `.xls` files
- Updated `handleUpload()` function to:
  - Read Excel file as ArrayBuffer
  - Parse Excel workbook using `XLSX.read()`
  - Convert first sheet to JSON using `sheet_to_json()`
  - Send JSON data to backend (backend remains unchanged)
- Updated UI labels and example format
- Added table-based example showing expected Excel columns

### 2. Dependencies Added
- `xlsx`: ^9.x.x (for Excel file parsing)

## How to Create Excel File

### Excel Column Headers (First Row):
```
registrationId | firstName | lastName | fatherName | motherName | email | mobile | aadhaar | password | status | dob | gender | examCity1 | examCity2 | examCity3
```

### Sample Data Format:
| registrationId | firstName | lastName | fatherName | motherName | email | mobile | aadhaar | password | status | dob | gender | examCity1 | examCity2 | examCity3 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| DUMMY-001 | John | Doe | Mr. John Sr. | Mrs. Jane Doe | john@example.com | 9999999990 | 180292309561 | password123 | fee-paid | 1998-05-15 | Male | Jaipur | Jodhpur | Udaipur |
| DUMMY-002 | Jane | Smith | Mr. Robert Smith | Mrs. Mary Smith | jane@example.com | 9999999991 | 180292309562 | password123 | fee-paid | 1999-03-20 | Female | Delhi | Noida | Gurgaon |

> Tip: The upload also accepts common Aadhaar header variations like `aadhaar`, `aadhar`, `aadhaar no`, or `aadhar no`.

## Usage Steps

1. **Create Excel File**:
   - Open Microsoft Excel or Google Sheets
   - Add headers in first row (as shown above)
   - Add candidate data in rows below
   - Save as `.xlsx` format

2. **Upload**:
   - Go to Admin Dashboard
   - Navigate to Dummy Data Upload section
   - Select Portal Type (Exam or Internship)
   - Choose Excel file using file input
   - Click "Upload Dummy Data"

3. **What Happens**:
   - Excel file is read and converted to JSON array
   - Backend processes the data (adds salt to registrationId, email, mobile for uniqueness)
   - Passwords are hashed using bcrypt
   - Data is inserted into database

## Portal-Specific Status Values

### Exam Portal (ExamUser)
- `registered`
- `fee-pending`
- `fee-paid`
- `admit-card-issued`
- `rejected`

### Internship Portal (InternshipUser)
- `pending`
- `approved`
- `rejected`

## Backend Compatibility

✅ **No changes needed** - Backend API remains the same:
- Endpoint: `POST /admin/upload-dummy`
- Expected data: Array of objects (comes from Excel conversion)
- All existing validation and processing works as before

## Error Handling

The component handles these errors:
- Empty file selection
- Invalid Excel format
- Empty spreadsheet
- API validation errors
- Server errors

## Testing

You can use the sample data in `dummy-data-sample.json` file to create your Excel test file.

### Excel Creation Tools:
- Microsoft Excel (office.com or desktop)
- Google Sheets (sheets.google.com)
- LibreOffice Calc
- Any Excel-compatible application

## Notes

- Only first sheet of Excel workbook is processed
- Column headers must exactly match field names
- Data validation happens on backend
- Aadhaar values from Excel are preserved exactly when they are 12 digits. Duplicate unique fields like email/mobile are adjusted only when needed.
- Passwords should be plain text (will be hashed)

