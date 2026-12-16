import { NotFoundError } from './httpError.ts';

export interface Todo {
  id: number;
  title: string;
  done: boolean;
  createdAt: string;
}

export interface TodoState {
  nextId: number;
  items: Todo[];
}

export type TodoPatch = Partial<Pick<Todo, 'title' | 'done'>>;

export function listTodos(state: TodoState, done?: boolean): Todo[] {
  if (done === undefined) {
    return state.items;
  }

  return state.items.filter((todo) => todo.done === done);
}

export function findTodo(state: TodoState, id: number): Todo {
  const todo = state.items.find((item) => item.id === id);

  if (!todo) {
    throw new NotFoundError(`Задача с id ${id} не найдена`);
  }

  return todo;
}

export function createTodo(
  state: TodoState,
  title: string,
  now: string,
): TodoState {
  const todo: Todo = {
    id: state.nextId,
    title,
    done: false,
    createdAt: now,
  };

  return {
    nextId: state.nextId + 1,
    items: [...state.items, todo],
  };
}

export function updateTodo(
  state: TodoState,
  id: number,
  patch: TodoPatch,
): TodoState {
  findTodo(state, id);

  return {
    ...state,
    items: state.items.map((todo) =>
      todo.id === id ? { ...todo, ...patch } : todo,
    ),
  };
}

export function removeTodo(state: TodoState, id: number): TodoState {
  findTodo(state, id);

  return {
    ...state,
    items: state.items.filter((todo) => todo.id !== id),
  };
}
