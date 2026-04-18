import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { AppState, AppAction, Task, Idea, AppSettings, RecurringTask, CustomTag } from '../types';
import { loadAll, saveTasks, saveIdeas, saveSettings, saveRecurring, saveTags, eraseAll, DEFAULT_TAGS } from '../services/storage';
import { refreshReminder, setupAndroidChannel } from '../services/notifications';

const initialState: AppState = {
  tasks: [],
  ideas: [],
  recurringTasks: [],
  customTags: DEFAULT_TAGS,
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
    case 'ADD_TAG':
      return { ...state, customTags: [...state.customTags, action.payload] };
    case 'UPDATE_TAG':
      return { ...state, customTags: state.customTags.map(t => t.id === action.payload.id ? action.payload : t) };
    case 'DELETE_TAG':
      return { ...state, customTags: state.customTags.filter(t => t.id !== action.payload) };
    case 'REORDER_TAGS':
      return { ...state, customTags: action.payload };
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
  addTag: (tag: CustomTag) => void;
  updateTag: (tag: CustomTag) => void;
  deleteTag: (id: string) => void;
  reorderTags: (tags: CustomTag[]) => void;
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

  useEffect(() => {
    if (!state.isLoaded) return;
    saveTags(state.customTags);
  }, [state.customTags]);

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
  const addTag = useCallback((tag: CustomTag) => dispatch({ type: 'ADD_TAG', payload: tag }), []);
  const updateTag = useCallback((tag: CustomTag) => dispatch({ type: 'UPDATE_TAG', payload: tag }), []);
  const deleteTag = useCallback((id: string) => dispatch({ type: 'DELETE_TAG', payload: id }), []);
  const reorderTags = useCallback((tags: CustomTag[]) => dispatch({ type: 'REORDER_TAGS', payload: tags }), []);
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
        updateSettings,
        addTag, updateTag, deleteTag, reorderTags,
        resetAll,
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
