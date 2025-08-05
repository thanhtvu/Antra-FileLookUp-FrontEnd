import React, { useState } from 'react';
import './App.css';
import FileLookup from './FileLookup'; // Import the new component

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // To choose & open a new file, in order to upload
  const handleFileChange = (event) => {
    setSelectedFile(event.target.files[0]);
    setStatusMessage('');
  };

  // 
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setStatusMessage('Please select a file first.');
      return;
    }

    setIsLoading(true);
    setStatusMessage('Getting upload URL...');

    try {
      // Process to upload a file to S3 bucket:
      // 1. Get presigned URL from our Spring Boot backend
      const presignedUrlResponse = await fetch(`${process.env.REACT_APP_API_BASE_URL}/files/presigned-url?filename=${selectedFile.name}`);
      if (!presignedUrlResponse.ok) throw new Error('Failed to get upload URL.');
      
      const { url } = await presignedUrlResponse.json();
      setStatusMessage('Uploading file to S3...');

      // 2. Upload the file directly to S3 using the presigned URL
      const uploadResponse = await fetch(url, {
        method: 'PUT',
        body: selectedFile,
      });

      if (!uploadResponse.ok) throw new Error('S3 upload failed.');
      
      setStatusMessage('Saving metadata...');

      // Process to save File's Infor to DynamoDB:
      // 3. Notify our backend to save the metadata
      const s3FileUrl = url.split('?')[0]; // Get the clean URL
      const metadata = {
        filename: selectedFile.name,
        s3Url: s3FileUrl,
        size: selectedFile.size,
        uploadTimestamp: new Date().toISOString(),
      };

      const metadataResponse = await fetch(`${process.env.REACT_APP_API_BASE_URL}/files/metadata`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(metadata),
      });

      if (!metadataResponse.ok) throw new Error('Failed to save metadata.');

      setStatusMessage(`Success! File '${selectedFile.name}' uploaded.`);
      setSelectedFile(null);
      event.target.reset(); // Reset the form
    } catch (error) {
      console.error('Upload failed:', error);
      setStatusMessage(`Error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container">
      <header>
        <h1>File Upload & Lookup Platform</h1>
        <p>Upload a file directly to AWS S3</p>
      </header>
      <form onSubmit={handleSubmit} className="upload-form">
        <label htmlFor="file-upload" className="custom-file-upload">
          {selectedFile ? selectedFile.name : 'Choose File'}
        </label>
        <input id="file-upload" type="file" onChange={handleFileChange} />
        <button type="submit" disabled={isLoading || !selectedFile}>
          {isLoading ? 'Uploading...' : 'Upload'}
        </button>
      </form>
      {statusMessage && <p className="status-message">{statusMessage}</p>}
      
      {/* Add the FileLookup component here */}
      <FileLookup />
    </div>
  );
}

export default App;
