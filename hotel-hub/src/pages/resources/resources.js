import React from 'react';
import { db, addDoc, collection } from '../../index.js';

function Resources() {
  const resourcesList = [
    { id: 1, name: 'Hotel Policies PDF', url: '#' },
    { id: 2, name: 'Restaurant Menu', url: '#' },
    { id: 3, name: 'Local Attractions', url: '#' }
  ];

  return (
    <div style={{ padding: '1rem' }}>
      <h1>Resources</h1>
      <ul>
        {resourcesList.map(resource => (
          <li key={resource.id}>
            <a href={resource.url} target="_blank" rel="noopener noreferrer">
              {resource.name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Resources;
