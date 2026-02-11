
import * as XLSX from 'xlsx';
import { DataRow, DataState } from '../types';

/**
 * 解析 Excel 檔案並回傳標題與資料列
 */
export const parseExcelFile = async (file: File): Promise<DataState> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' }) as DataRow[];

        if (jsonData.length === 0) {
          resolve({ headers: [], rows: [], originalRows: [] });
          return;
        }

        const headers = Object.keys(jsonData[0]);
        resolve({ headers, rows: jsonData, originalRows: [...jsonData] });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
};

/**
 * 將資料匯出回 Excel 檔案
 */
export const exportToExcel = (rows: DataRow[], fileName: string = '清洗後的資料.xlsx') => {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '清洗結果');
  XLSX.writeFile(workbook, fileName);
};

/**
 * 生成含有常見問題的測試資料集
 */
export const generateSampleData = (): DataState => {
  const headers = ['編號', '姓名', '電子郵件', '加入日期', '狀態'];
  const rows: DataRow[] = [
    { '編號': '1', '姓名': ' 王大明 ', '電子郵件': 'ming@example.com', '加入日期': '2023-01-15', '狀態': '啟用' },
    { '編號': '2', '姓名': '林美美', '電子郵件': 'mei@example.com', '加入日期': '15/02/2023', '狀態': '待處理' },
    { '編號': '1', '姓名': ' 王大明 ', '電子郵件': 'ming@example.com', '加入日期': '2023-01-15', '狀態': '啟用' }, // 重複項
    { '編號': '3', '姓名': '  陳小華', '電子郵件': 'hua@test.org', '加入日期': '2023.03.10', '狀態': '啟用' },
    { '編號': '', '姓名': '', '電子郵件': '', '加入日期': '', '狀態': '' }, // 空白列
    { '編號': '4', '姓名': '張三', '電子郵件': 'san@w.com', '加入日期': '2023-04-20', '狀態': '停用 ' },
    { '編號': '5', '姓名': '李四 ', '電子郵件': 'si@web.com', '加入日期': '05-12-2022', '狀態': '啟用' },
    { '編號': '5', '姓名': '李四 ', '電子郵件': 'si@web.com', '加入日期': '05-12-2022', '狀態': '啟用' }, // 重複項
    { '編號': '6', '姓名': '趙六', '電子郵件': 'liu@mail.com', '加入日期': '2023/06/30', '狀態': '啟用' },
    { '編號': '7', '姓名': '孫七', '電子郵件': 'qi@corp.com', '加入日期': '2023-07-04', '狀態': '待處理' },
  ];

  return {
    headers,
    rows,
    originalRows: JSON.parse(JSON.stringify(rows))
  };
};

/**
 * 清洗：刪除完全重複的資料列
 */
export const removeDuplicates = (rows: DataRow[]): { cleaned: DataRow[], count: number } => {
  const seen = new Set();
  const cleaned = rows.filter(row => {
    const serialized = JSON.stringify(row);
    if (seen.has(serialized)) return false;
    seen.add(serialized);
    return true;
  });
  return { cleaned, count: rows.length - cleaned.length };
};

/**
 * 清洗：刪除內容完全空白的橫列
 */
export const removeEmptyRows = (rows: DataRow[]): { cleaned: DataRow[], count: number } => {
  const cleaned = rows.filter(row => {
    return Object.values(row).some(val => val !== null && val !== undefined && String(val).trim() !== '');
  });
  return { cleaned, count: rows.length - cleaned.length };
};

/**
 * 清洗：修剪所有文字欄位的前後多餘空白
 */
export const trimWhitespace = (rows: DataRow[]): { cleaned: DataRow[], count: number } => {
  let count = 0;
  const cleaned = rows.map(row => {
    const newRow = { ...row };
    Object.keys(newRow).forEach(key => {
      if (typeof newRow[key] === 'string') {
        const original = newRow[key];
        const trimmed = original.trim();
        if (original !== trimmed) {
          newRow[key] = trimmed;
          count++;
        }
      }
    });
    return newRow;
  });
  return { cleaned, count };
};

/**
 * 清洗：嘗試將日期欄位格式化為標準 YYYY-MM-DD
 */
export const standardizeDates = (rows: DataRow[]): { cleaned: DataRow[], count: number } => {
  let count = 0;
  const dateRegex = /(\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4})/;

  const cleaned = rows.map(row => {
    const newRow = { ...row };
    Object.keys(newRow).forEach(key => {
      const val = String(newRow[key]);
      if (dateRegex.test(val)) {
        const date = new Date(val);
        if (!isNaN(date.getTime())) {
          const formatted = date.toISOString().split('T')[0];
          if (val !== formatted) {
            newRow[key] = formatted;
            count++;
          }
        }
      }
    });
    return newRow;
  });
  return { cleaned, count };
};
