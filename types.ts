
export type DataRow = Record<string, any>;

export interface Notification {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

export interface DataState {
  headers: string[];
  rows: DataRow[];
  originalRows: DataRow[]; // For reset functionality
}

export interface CleaningStats {
  duplicatesRemoved: number;
  emptyRowsRemoved: number;
  cellsTrimmed: number;
  datesFixed: number;
}
