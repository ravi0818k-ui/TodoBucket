import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { AppState, AppAction, Task, Idea, AppSettings, RecurringTask } from '../types';
import { loadAll, saveTasks, saveIdeas, saveSettings, saveRecurring, eraseAll } from '../services/storage';
import { refreshReminder, setupAndroidChannel } from '../services/notifications';

const initialState: AppState = {
  tasks: [],
  ideas: [],
  recurringTasks: [],
  settings: { notificationEnabled: false, notificationTime: '09:00' },
  isLoaded: false,
};

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'LOAD_ALL':
      return { ...state, ...action.payload, isLoaded: true };
    case 'ADD_TASK':
      return { ...state, tasks: [action.payload, ...state.tasks] };
    case 'UPDATE_TASK':
      return {
        ...state,
        tasks: state.tasks.map(t => (t.id === action.payload.id ? action.payload : t)),
      };
    case 'DELETE_TASK':
      return { ...state, tasks: state.tasks.filter(t => t.id !== action.payload) };
    case 'ADD_IDEA':
      return { ...state, ideas: [action.payload, ...state.ideas] };
    case 'DELETE_IDEA':
      return { ...state, ideas: state.ideas.filter(i => i.id !== action.payload) };
    case 'ADD_RECURRING':
      return { ...state, recurringTasks: [action.payload, ...state.recurringTasks] };
    case 'UPDATE_RECURRING':
      return {
        ...state,
        recurringTasks: state.recurringTasks.map(r =>
          r.id === action.payload.id ? action.payload : r
        ),
      };
    case 'DELETE_RECURRING':
      return { ...state, recurringTasks: state.recurringTasks.filter(r => r.id !== action.payload) };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };
    case 'RESET_ALL':
      return { ...initialState, isLoaded: true };
    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  addTask: (task: Task) => void;
  updateTask: (task: Task) => void;
  deleteTask: (id: string) => void;
  addIdea: (idea: Idea) => void;
  deleteIdea: (id: string) => void;
  addRecurring: (task: RecurringTask) => void;
  updateRecurring: (task: RecurringTask) => void;
  deleteRecurring: (id: string) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  resetAll: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    (async () => {
      await setupAndroidChannel();
      const data = await loadAll();
      dispatch({ type: 'LOAD_ALL', payload: data });
    })();
  }, []);

  useEffect(() => {
    if (!state.isLoaded) return;
    saveTasks(state.tasks);
    if (state.settings.notificationEnabled && state.settings.notificationTime) {
      refreshReminder(state.settings.notificationEnabled, state.settings.notificationTime);
    }
  }, [state.tasks]);

  useEffect(() => {
    if (!state.isLoaded) return;
    saveIdeas(state.ideas);
  }, [state.ideas]);

  useEffect(() => {
    if (!state.isLoaded) return;
    saveRecurring(state.recurringTasks);
  }, [state.recurringTasks]);

  useEffect(() => {
    if (!state.isLoaded) return;
    saveSettings(state.settings);
    refreshReminder(state.settings.notificationEnabled, state.settings.notificationTime);
  }, [state.settings]);

  const addTask = useCallback((task: Task) => dispatch({ type: 'ADD_TASK', payload: task }), []);
  const updateTask = useCallback((task: Task) => dispatch({ type: 'UPDATE_TASK', payload: task }), []);
  const deleteTask = useCallback((id: string) => dispatch({ type: 'DELETE_TASK', payload: id }), []);
  const addIdea = useCallback((idea: Idea) => dispatch({ type: 'ADD_IDEA', payload: idea }), []);
  const deleteIdea = useCallback((id: string) => dispatch({ type: 'DELETE_IDEA', payload: id }), []);
  const addRecurring = useCallback((task: RecurringTask) => dispatch({ type: 'ADD_RECURRING', payload: task }), []);
  const updateRecurring = useCallback((task: RecurringTask) => dispatch({ type: 'UPDATE_RECURRING', payload: task }), []);
  const deleteRecurring = useCallback((id: string) => dispatch({ type: 'DELETE_RECURRING', payload: id }), []);
  const updateSettings = useCallback(
    (settings: Partial<AppSettings>) => dispatch({ type: 'UPDATE_SETTINGS', payload: settings }),
    []
  );
  const resetAll = useCallback(async () => {
    await eraseAll();
    dispatch({ type: 'RESET_ALL' });
  }, []);

  return (
    <AppContext.Provider
      value={{
        state, dispatch,
        addTask, updateTask, deleteTask,
        addIdea, deleteIdea,
        addRecurring, updateRecurring, deleteRecurring,
        updateSettings, resetAll,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
