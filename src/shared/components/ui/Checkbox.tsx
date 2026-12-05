import React from 'react';
import type { CheckboxProps as MuiCheckboxProps} from '@mui/material';
import { Checkbox as MuiCheckbox, FormControlLabel } from '@mui/material';

export interface CheckboxProps extends MuiCheckboxProps {
  label?: string;
}

export const Checkbox = React.forwardRef<HTMLButtonElement, CheckboxProps>(
  ({ label, sx, ...props }, ref) => {
    if (label) {
      return (
        <FormControlLabel
          control={<MuiCheckbox ref={ref} sx={sx} {...props} />}
          label={label}
        />
      );
    }
    return <MuiCheckbox ref={ref} sx={sx} {...props} />;
  }
);
Checkbox.displayName = 'Checkbox';
