import React from 'react';
import type {
  SxProps,
  Theme} from '@mui/material';
import {
  Table as MuiTable,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper
} from '@mui/material';

export interface TableColumn<T = Record<string, unknown>> {
  key: string;
  label: string;
  render?: (row: T) => React.ReactNode;
}

export interface TableProps<T = Record<string, unknown>> {
  columns?: TableColumn<T>[];
  data?: T[];
  children?: React.ReactNode;
  sx?: SxProps<Theme>;
}

export function Table<T extends { id?: string | number }>({
  columns,
  data,
  children,
  sx,
}: TableProps<T>) {
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto', ...sx }}>
      <MuiTable size="small">
        {columns && data ? (
          <>
            <TableHead>
              <TableRow>
                {columns.map((column) => (
                  <TableCell key={column.key} sx={{ fontWeight: 600 }}>
                    {column.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {data.map((row, idx) => (
                <TableRow key={row.id ?? idx} hover>
                  {columns.map((column) => (
                    <TableCell key={column.key}>
                      {column.render
                        ? column.render(row)
                        : String((row as Record<string, unknown>)[column.key] ?? '-')}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </>
        ) : (
          children
        )}
      </MuiTable>
    </TableContainer>
  );
}

export { TableBody, TableCell, TableContainer, TableHead, TableRow };
