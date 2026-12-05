import React from 'react';
import { Tabs as MuiTabs, Tab as MuiTab, Box } from '@mui/material';

export interface TabItem {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface TabsProps {
  value: string;
  onChange: (value: string) => void;
  items?: TabItem[];
  children?: React.ReactNode;
}

export const Tabs: React.FC<TabsProps> = ({ value, onChange, items, children }) => (
  <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
    <MuiTabs value={value} onChange={(_, next) => onChange(String(next))}>
      {items
        ? items.map((item) => (
            <MuiTab key={item.value} label={item.label} value={item.value} disabled={item.disabled} />
          ))
        : children}
    </MuiTabs>
  </Box>
);

export const Tab = MuiTab;
