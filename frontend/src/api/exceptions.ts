import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export interface Exception {
  id: number;
  exception_date: string;
  plant_id: string;
  product_code: string;
  planned_units: number;
  actual_units: number;
  deficit_percentage: number;
  severity: 'medium' | 'high';
  status: 'open' | 'acknowledged' | 'resolved';
  created_at: string;
  updated_at: string;
}

export interface TrendPoint {
  date: string;
  planned_units: number | null;
  actual_units: number | null;
}

export interface ExceptionDetail extends Exception {
  trend: TrendPoint[];
}

export interface Filters {
  product_code?: string;
  severity?: string;
  status?: string;
  plant_id?: string;
  date_range?: string;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

// 1. Fetch Exceptions with filtering
export const fetchExceptions = async (filters: Filters): Promise<Exception[]> => {
  const params = new URLSearchParams();
  if (filters.product_code) params.append('product_code', filters.product_code);
  if (filters.severity) params.append('severity', filters.severity);
  if (filters.status) params.append('status', filters.status);

  const response = await fetch(`${API_BASE_URL}/exceptions?${params.toString()}`);
  if (!response.ok) {
    throw new Error('Failed to fetch exceptions');
  }
  return response.json();
};

export const useExceptions = (filters: Filters) => {
  return useQuery<Exception[]>({
    queryKey: ['exceptions', filters],
    queryFn: () => fetchExceptions(filters),
  });
};

// 2. Fetch Exception Detail (with 7-day trend)
export const fetchExceptionDetail = async (id: number): Promise<ExceptionDetail> => {
  const response = await fetch(`${API_BASE_URL}/exceptions/${id}`);
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Exception not found');
    }
    throw new Error('Failed to fetch exception detail');
  }
  return response.json();
};

export const useExceptionDetails = (id: number | null) => {
  return useQuery<ExceptionDetail>({
    queryKey: ['exceptionDetail', id],
    queryFn: () => fetchExceptionDetail(id!),
    enabled: id !== null, // Only run query if id is selected
  });
};

// 3. Update Exception Status Mutation (PATCH)
interface UpdateStatusParams {
  id: number;
  status: 'acknowledged' | 'resolved';
}

export const updateExceptionStatus = async ({ id, status }: UpdateStatusParams): Promise<Exception> => {
  const response = await fetch(`${API_BASE_URL}/exceptions/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    throw new Error('Failed to update status');
  }
  return response.json();
};

export const useUpdateExceptionStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateExceptionStatus,
    onSuccess: (updatedException) => {
      // Invalidate queries to refresh the main exception list and the detail drawer
      queryClient.invalidateQueries({ queryKey: ['exceptions'] });
      queryClient.invalidateQueries({ queryKey: ['exceptionDetail', updatedException.id] });
    },
  });
};
