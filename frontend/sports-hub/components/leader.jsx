import React from 'react';
import './css/leader.css';

const Leaderboard = ({ users, currentUserId }) => {
  return (
    <div className="leaderboard">
      <h3>Leaderboard</h3>
      <ul>
        {users.map(user => (
          <li key={user.id} className={user.id === currentUserId ? 'highlight' : ''}>
            {user.name} - {user.total_point} pts ({user.accuracy}%)
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Leaderboard;
