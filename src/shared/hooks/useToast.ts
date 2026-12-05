import { useToastContext } from '../components/feedback/ToastProvider';

export const useToast = () => {
  return useToastContext();
};
