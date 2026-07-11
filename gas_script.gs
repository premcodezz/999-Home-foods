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
