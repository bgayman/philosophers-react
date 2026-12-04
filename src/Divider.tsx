import React from 'react';
import theme from './theme';

const Divider: React.FC = () => {
  return (
    <div
      style={{
        height: '1px',
        backgroundColor: theme.divider,
        width: '100%',
      }}
    />
  );
};

export default Divider;