
import React, { useState } from 'react';

function FileLookup() {
  const [filename, setFilename] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSearch = async (event) => {
    event.preventDefault();
    if (!filename) {
      setErrorMessage('Please enter a filename to search.');
      return;
    }

    setIsLoading(true);
    setSearchResult(null);
    setErrorMessage('');

    try {
      const response = await fetch(`${process.env.REACT_APP_LOOKUP_API_BASE_URL}/lookup/${filename}`);
      
      if (response.status === 404) {
        setErrorMessage(`File '${filename}' not found.`);
        return;
      }
      
      if (!response.ok) {
        throw new Error('An error occurred while searching.');
      }

      const data = await response.json();
      setSearchResult(data);

    } catch (error) {
      console.error("Search failed:", error);
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="lookup-container">
      <hr className="divider" />
      <h2>Find a File</h2>
      <p>Search for metadata by filename.</p>
      <form onSubmit={handleSearch} className="lookup-form">
        <input
          type="text"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          placeholder="Enter exact filename..."
          className="lookup-input"
        />
        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {errorMessage && <p className="status-message error">{errorMessage}</p>}
      
      {searchResult && (
        <div className="result-card">
          <h3>Search Result</h3>
          <p><strong>Filename:</strong> {searchResult.filename}</p>
          <p><strong>S3 URL:</strong> <a href={searchResult.s3Url} target="_blank" rel="noopener noreferrer">{searchResult.s3Url}</a></p>
          <p><strong>Size:</strong> {searchResult.size} bytes</p>
          <p><strong>Uploaded:</strong> {new Date(searchResult.uploadTimestamp).toLocaleString()}</p>
        </div>
      )}
    </div>
  );
}

export default FileLookup;
