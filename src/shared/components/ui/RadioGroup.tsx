import React from 'react';
import type {
  SxProps,
  Theme} from '@mui/material';
import {
  FormControl,
  FormLabel,
  RadioGroup as MuiRadioGroup,
  Radio,
  FormControlLabel
} from '@mui/material';

export interface RadioOption {
  label: string;
  value: string;
}

export interface RadioGroupProps {
  label?: string;
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
  row?: boolean;
  sx?: SxProps<Theme>;
}

export const RadioGroup: React.FC<RadioGroupProps> = ({
  label,
  options,
  value,
  onChange,
  row = false,
  sx,
}) => (
  <FormControl sx={sx}>
    {label && <FormLabel>{label}</FormLabel>}
    <MuiRadioGroup row={row} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((opt) => (
        <FormControlLabel
          key={opt.value}
          value={opt.value}
          control={<Radio />}
          label={opt.label}
        />
      ))}
    </MuiRadioGroup>
  </FormControl>
);
