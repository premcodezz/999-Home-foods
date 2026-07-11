function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var base64Data = data.base64;
    var filename = data.filename;
    var mimeType = data.mimeType;

    // Decode base64
    var decoded = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(decoded, mimeType, filename);

    // Replace this with your actual Google Drive Folder ID
    // You can find the Folder ID in the URL when you open the folder in Google Drive
    // Example: https://drive.google.com/drive/folders/1ABCDEFG1234567890 (The ID is 1ABCDEFG1234567890)
    var FOLDER_ID = "1rHZ-dq_q94oxhvkIZ9Z6kYFMDoMSa_hG"; 
    
    var folder;
    try {
      folder = DriveApp.getFolderById(FOLDER_ID);
    } catch (e) {
      // Fallback to root if folder ID is invalid or not set
      folder = DriveApp.getRootFolder();
    }

    // Save to the specific folder
    var file = folder.createFile(blob);
    
    // Set permissions to "Anyone with the link can view"
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    var url = file.getUrl();

    return ContentService.createTextOutput(JSON.stringify({
      "status": "success",
      "url": url
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      "status": "error",
      "error": error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// Needed to handle CORS preflight requests from the browser
function doOptions(e) {
  return ContentService.createTextOutput("OK")
    .setMimeType(ContentService.MimeType.TEXT);
}

function doGet(e) {
  try {
    // Replace with the ID of your Google Sheet!
    // Example: https://docs.google.com/spreadsheets/d/1XyZABCDEFG/edit -> ID is 1XyZABCDEFG
    var SHEET_ID = "1hisHRrTr7JXT7-kM-nsQ6yHj3IJw7htAYas0OPCT1dE";
    var sheet = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
    var data = sheet.getDataRange().getValues();
    
    if (data.length === 0) {
       return ContentService.createTextOutput("[]").setMimeType(ContentService.MimeType.JSON);
    }
    
    var headers = data[0];
    var jsonArray = [];
    for (var i = 1; i < data.length; i++) {
       var row = data[i];
       var obj = {};
       for (var j = 0; j < headers.length; j++) {
         obj[headers[j]] = row[j];
       }
       jsonArray.push(obj);
    }
    
    return ContentService.createTextOutput(JSON.stringify(jsonArray)).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({"error": error.toString()})).setMimeType(ContentService.MimeType.JSON);
  }
}
