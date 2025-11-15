/**
 * NOTE: This is a MOCKED implementation of the Google Drive integration.
 * A real-world implementation requires a complex setup in the Google Cloud Console
 * to get an OAuth 2.0 Client ID and an API Key.
 * 
 * To make this work, a developer would need to:
 * 1.  Go to https://console.cloud.google.com/
 * 2.  Create a new project.
 * 3.  Enable the "Google Drive API" and "Google Picker API".
 * 4.  Go to "Credentials", create an "OAuth 2.0 Client ID" for a Web application,
 *     and configure the authorized JavaScript origins (the URL where this app is hosted).
 * 5.  Create an "API Key" and restrict it to the Picker API.
 * 6.  Load the Google API scripts in index.html:
 *     <script async defer src="https://apis.google.com/js/api.js"></script>
 *     <script async defer src="https://accounts.google.com/gsi/client"></script>
 * 7.  Replace the mocked logic below with the official `gapi` and `google.picker` APIs,
 *     using the obtained Client ID and API Key to authenticate the user and open the file picker.
 */

/**
 * Simulates picking a file from Google Drive.
 * In a real implementation, this would use the Google Picker API after an OAuth 2.0 flow.
 * @param acceptMimeTypes A string of accepted MIME types (e.g., 'image/*,video/mp4')
 * @returns A Promise that resolves with a mock File object.
 */
export async function pickFileFromDrive(acceptMimeTypes: string): Promise<File> {
  console.log('Simulating Google Drive Picker for types:', acceptMimeTypes);

  // Simulate network delay and user selection time
  await new Promise(resolve => setTimeout(resolve, 1500));

  // Determine what kind of mock file to create based on the accepted types
  let fileName = 'mock-document-from-drive.txt';
  let fileContent = 'This is the content of a mock document selected from Google Drive.';
  let fileType = 'text/plain';

  if (acceptMimeTypes.includes('video')) {
    fileName = 'mock-video-from-drive.mp4';
    fileContent = 'mock-video-content'; // Content doesn't matter for the mock
    fileType = 'video/mp4';
  } else if (acceptMimeTypes.includes('image')) {
    fileName = 'mock-image-from-drive.png';
    fileContent = 'mock-image-content';
    fileType = 'image/png';
  } else if (acceptMimeTypes.includes('audio')) {
    fileName = 'mock-audio-from-drive.mp3';
    fileContent = 'mock-audio-content';
    fileType = 'audio/mpeg';
  }

  // Simulate a successful file selection
  const mockBlob = new Blob([fileContent], { type: fileType });
  const mockFile = new File([mockBlob], fileName, { type: fileType });

  console.log('Simulated file selection:', mockFile);
  return mockFile;
}
