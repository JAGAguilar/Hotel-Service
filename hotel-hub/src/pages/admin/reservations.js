import React, { useState } from 'react';

function Admin() {
  const [users, setUsers] = useState([
    { id: 1, name: 'Alice', role: 'Manager' },
    { id: 2, name: 'Bob', role: 'Staff' }
  ]);

  const handlePromote = (userId) => {
    setUsers(prevUsers =>
      prevUsers.map(user => 
        user.id === userId ? { ...user, role: 'Admin' } : user
      )
    );
  };

  return (
    <div style={{ padding: '1rem' }}>
      <h1>Admin Panel</h1>
      <ul>
        {users.map(user => (
          <li key={user.id}>
            {user.name} — {user.role}
            {user.role !== 'Admin' && (
              <button onClick={() => handlePromote(user.id)} style={{ marginLeft: '1rem' }}>
                Promote to Admin
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Admin;
