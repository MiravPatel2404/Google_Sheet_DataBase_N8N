export type Status = 'Pending' | 'In Progress' | 'Completed';

export interface Task {
  row_number?: number;
  TaskID: string;
  ProjectID: string;
  TaskName: string;
  AssignedTo: string;
  Status: Status | string;
}

export interface ApiResponse {
  message?: string;
  [key: string]: any;
}