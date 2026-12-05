import React, { useRef } from 'react';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { validateFile } from '../../services/storage';
import { formatFileSize } from '../../utils/formatting';

export interface FileUploaderProps {
  onFilesSelected: (files: File[]) => void;
  selectedFiles?: File[];
  onRemoveFile?: (index: number) => void;
  disabled?: boolean;
  multiple?: boolean;
  label?: string;
  onError?: (message: string) => void;
}

export const FileUploader: React.FC<FileUploaderProps> = ({
  onFilesSelected,
  selectedFiles = [],
  onRemoveFile,
  disabled = false,
  multiple = true,
  label = 'Attach Files',
  onError,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const validFiles: File[] = [];
    for (const file of files) {
      const err = validateFile(file);
      if (err) {
        onError?.(err);
      } else {
        validFiles.push(file);
      }
    }

    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }
    e.target.value = '';
  };

  return (
    <Box>
      <input
        ref={inputRef}
        type="file"
        multiple={multiple}
        hidden
        disabled={disabled}
        onChange={handleFileChange}
      />
      <Button
        variant="outlined"
        startIcon={<CloudUploadIcon />}
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        {label}
      </Button>
      <Typography variant="caption" color="text.secondary" sx={{ ml: 1.5 }}>
        Max 50 MB per file (PDF, docs, slides, images, text, zip)
      </Typography>
      {selectedFiles.length > 0 && (
        <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1.5 }}>
          {selectedFiles.map((file, index) => (
            <Chip
              key={`${file.name}-${index}`}
              icon={<AttachFileIcon />}
              label={`${file.name} (${formatFileSize(file.size)})`}
              onDelete={onRemoveFile ? () => onRemoveFile(index) : undefined}
              size="small"
            />
          ))}
        </Stack>
      )}
    </Box>
  );
};
