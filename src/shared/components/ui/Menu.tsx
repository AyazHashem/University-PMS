import React from 'react';
import type { MenuProps as MuiMenuProps } from '@mui/material';
import { Menu as MuiMenu, MenuItem } from '@mui/material';

export interface SimpleMenuOption {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export interface MenuProps extends Omit<MuiMenuProps, 'children'> {
  options?: SimpleMenuOption[];
  children?: React.ReactNode;
}

export const Menu: React.FC<MenuProps> = ({ options, children, ...props }) => (
  <MuiMenu {...props}>
    {options
      ? options.map((opt) => (
          <MenuItem
            key={opt.label}
            disabled={opt.disabled}
            onClick={(e) => {
              opt.onClick();
              props.onClose?.(e, 'backdropClick');
            }}
          >
            {opt.label}
          </MenuItem>
        ))
      : children}
  </MuiMenu>
);
