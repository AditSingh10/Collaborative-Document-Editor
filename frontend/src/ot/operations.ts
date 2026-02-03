export type OperationType = 'insert' | 'delete';

export interface Operation {
  type: OperationType;
  position: number;
  content: string;
  version: number;
  userId: string;
  timestamp: number;
}

export function transform(op1: Operation, op2: Operation): Operation {
  if (op1.userId === op2.userId) {
    return op1;
  }

  if (op1.type === 'insert' && op2.type === 'insert') {
    if (op1.position < op2.position) {
      return op1;
    } else if (op1.position > op2.position) {
      return { ...op1, position: op1.position + op2.content.length };
    } else {
      return op1.timestamp < op2.timestamp ? op1 : { ...op1, position: op1.position + op2.content.length };
    }
  }

  if (op1.type === 'insert' && op2.type === 'delete') {
    if (op1.position <= op2.position) {
      return op1;
    } else if (op1.position > op2.position + op2.content.length) {
      return { ...op1, position: op1.position - op2.content.length };
    } else {
      return { ...op1, position: op2.position };
    }
  }

  if (op1.type === 'delete' && op2.type === 'insert') {
    if (op1.position + op1.content.length <= op2.position) {
      return op1;
    } else if (op1.position >= op2.position) {
      return { ...op1, position: op1.position + op2.content.length };
    } else {
      const overlap = Math.min(op1.position + op1.content.length, op2.position) - op1.position;
      return {
        ...op1,
        content: op1.content.slice(0, overlap) + op1.content.slice(overlap),
        position: op1.position + op2.content.length
      };
    }
  }

  if (op1.type === 'delete' && op2.type === 'delete') {
    if (op1.position + op1.content.length <= op2.position) {
      return op1;
    } else if (op1.position >= op2.position + op2.content.length) {
      return { ...op1, position: op1.position - op2.content.length };
    } else {
      const start = Math.min(op1.position, op2.position);
      const end = Math.max(op1.position + op1.content.length, op2.position + op2.content.length);
      return {
        ...op1,
        position: start,
        content: op1.content.slice(0, op1.position - start) + op1.content.slice(op2.position + op2.content.length - op1.position)
      };
    }
  }

  return op1;
}

export function applyOperation(content: string, op: Operation): string {
  if (op.type === 'insert') {
    return content.slice(0, op.position) + op.content + content.slice(op.position);
  } else {
    return content.slice(0, op.position) + content.slice(op.position + op.content.length);
  }
}
