import React from 'react';
import type {
  SxProps,
  Theme} from '@mui/material';
import {
  FormControl,
  InputLabel,
  Select as MuiSelect,
  MenuItem
} from '@mui/material';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps {
  label?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  fullWidth?: boolean;
  size?: 'small' | 'medium';
  sx?: SxProps<Theme>;
}

export const Select: React.FC<SelectProps> = ({
  label,
  options,
  value,
  onChange,
  disabled = false,
  fullWidth = true,
  size = 'small',
  sx,
}) => {
  const labelId = React.useId();

  return (
    <FormControl fullWidth={fullWidth} size={size} disabled={disabled} sx={sx}>
      {label && <InputLabel id={labelId}>{label}</InputLabel>}
      <MuiSelect
        labelId={label ? labelId : undefined}
        label={label}
        value={value}
        onChange={(e) => onChange(String(e.target.value))}
      >
        {options.map((opt) => (
          <MenuItem key={opt.value} value={opt.value}>
            {opt.label}
          </MenuItem>
        ))}
      </MuiSelect>
    </FormControl>
  );
};
