import React, { useState } from 'react';
import { BookOpen, Check, Edit2, ExternalLink, Play, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { StudyLink, TaskPriority } from '../types';

export const TasksAndLibraryView: React.FC = () => {
  const {
    state,
    runtime,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    setLinkedTask,
    setActiveTab,
    addStudyChannel,
    removeStudyChannel,
    addStudyLink,
    removeStudyLink,
  } = useApp();

  const [subTab, setSubTab] = useState<'tasks' | 'library'>('tasks');

  // Task form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Study');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [deadline, setDeadline] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');
  const [editDeadline, setEditDeadline] = useState('');

  // Study library state
  const [chName, setChName] = useState('');
  const [chTopic, setChTopic] = useState('');
  const [chUrl, setChUrl] = useState('');
  const [chNotes, setChNotes] = useState('');

  const [linkTitle, setLinkTitle] = useState('');
  const [linkCategory, setLinkCategory] = useState('Lecture');
  const [linkKind, setLinkKind] = useState<StudyLink['kind']>('lecture');
  const [linkUrl, setLinkUrl] = useState('');

  const categories = Array.from(new Set(['All', 'Study', 'Reading', 'Assignment', 'Exam Prep', ...state.tasks.map((t) => t.category)]));
  const filteredTasks = state.tasks.filter((t) => filterCategory === 'All' || t.category === filterCategory);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      category: category.trim() || 'Study',
      priority,
      deadline,
    });
    setTitle('');
    setDeadline('');
  };

  const handleSaveEdit = (id: string) => {
    if (!editTitle.trim()) return;
    updateTask(id, {
      title: editTitle.trim(),
      category: editCategory.trim() || 'Study',
      priority: editPriority,
      deadline: editDeadline,
    });
    setEditingId(null);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-[var(--tone-tasks)]">
            {subTab === 'tasks' ? 'Daily Execution' : 'Curated Learning'}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {subTab === 'tasks' ? 'Task Board' : 'Distraction-Free Study Hub'}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {subTab === 'tasks'
              ? 'Plan clear priorities, set deadlines, and link any task directly to a focus timer.'
              : 'Jump straight to trusted educational channels and saved study links without feed traps.'}
          </p>
        </div>

        <div className="flex items-center gap-1 self-start rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setSubTab('tasks')}
            className={`min-h-[38px] rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'tasks'
                ? 'bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Task Board
          </button>
          <button
            type="button"
            onClick={() => setSubTab('library')}
            className={`min-h-[38px] rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'library'
                ? 'bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Study Hub
          </button>
        </div>
      </div>

      {subTab === 'tasks' ? (
        <div className="mt-8 space-y-8">
          {/* Add Task Form */}
          <form
            onSubmit={handleAddTask}
            className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:grid-cols-12"
          >
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Add a study task..."
              className="min-h-[44px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none sm:col-span-5"
            />
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="min-h-[44px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none sm:col-span-2"
            />
            <select
              aria-label="Task priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="min-h-[44px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none sm:col-span-2"
            >
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
            </select>
            <input
              type="date"
              aria-label="Optional deadline"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="min-h-[44px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none sm:col-span-2"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[var(--accent-color)] px-4 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:opacity-90 sm:col-span-1"
            >
              <Plus className="h-4 w-4" />
              <span className="sm:hidden">Add Task</span>
            </button>
          </form>

          {/* Category filter */}
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`min-h-[36px] rounded-md border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  filterCategory === cat
                    ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Task List */}
          {filteredTasks.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-muted)]">
              No tasks in this category.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
              {filteredTasks.map((task) => {
                const isEditing = editingId === task.id;
                const isLinked = runtime.linkedTaskId === task.id;

                if (isEditing) {
                  return (
                    <div key={task.id} className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-12">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="min-h-[40px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm sm:col-span-5"
                      />
                      <input
                        type="text"
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="min-h-[40px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm sm:col-span-2"
                      />
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                        className="min-h-[40px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm sm:col-span-2"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                      <input
                        type="date"
                        value={editDeadline}
                        onChange={(e) => setEditDeadline(e.target.value)}
                        className="min-h-[40px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm sm:col-span-2"
                      />
                      <div className="flex gap-2 sm:col-span-1">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(task.id)}
                          className="min-h-[40px] flex-1 rounded-md bg-[var(--accent-color)] px-2 text-xs font-medium text-[var(--accent-contrast)]"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={task.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        aria-label={`Mark ${task.title} as ${task.completed ? 'incomplete' : 'completed'}`}
                        onClick={() => toggleTask(task.id)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                          task.completed
                            ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                            : 'border-[var(--text-muted)]'
                        }`}
                      >
                        {task.completed && <Check className="h-3.5 w-3.5" strokeWidth={2.25} />}
                      </button>

                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            task.completed
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {task.category} · {task.priority} priority
                          {task.deadline ? ` · due ${task.deadline}` : ''}
                          {task.focusedMinutes > 0 ? ` · ${task.focusedMinutes}m focused` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {!task.completed && (
                        <button
                          type="button"
                          onClick={() => {
                            setLinkedTask(task.id);
                            setActiveTab('focus');
                          }}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md border px-3 text-xs font-medium whitespace-nowrap ${
                            isLinked
                              ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                              : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <Play className="h-3 w-3" />
                          <span>{isLinked ? 'Focusing' : 'Focus'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        aria-label="Edit task"
                        onClick={() => {
                          setEditingId(task.id);
                          setEditTitle(task.title);
                          setEditCategory(task.category);
                          setEditPriority(task.priority);
                          setEditDeadline(task.deadline);
                        }}
                        className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        aria-label="Delete task"
                        onClick={() => deleteTask(task.id)}
                        className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {/* Honest Platform Disclosure */}
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-start gap-3">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]" strokeWidth={1.75} />
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                This Study Library helps you go straight to deliberate educational content instead of algorithmic recommendation feeds or Shorts. Note: third-party apps cannot alter or remove YouTube Shorts inside the official YouTube application without unsupported modifications.
              </p>
            </div>
          </div>

          {/* Preferred Educational Channels */}
          <section>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Preferred Educational Channels
            </h2>

            <form
              className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:grid-cols-12"
              onSubmit={(e) => {
                e.preventDefault();
                if (!chName.trim() || !chUrl.trim()) return;
                addStudyChannel({
                  name: chName.trim(),
                  topic: chTopic.trim() || 'General',
                  url: chUrl.trim(),
                  notes: chNotes.trim(),
                });
                setChName('');
                setChTopic('');
                setChUrl('');
                setChNotes('');
              }}
            >
              <input
                type="text"
                value={chName}
                onChange={(e) => setChName(e.target.value)}
                placeholder="Channel name"
                className="min-h-[42px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-3"
              />
              <input
                type="text"
                value={chTopic}
                onChange={(e) => setChTopic(e.target.value)}
                placeholder="Subject"
                className="min-h-[42px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-2"
              />
              <input
                type="url"
                value={chUrl}
                onChange={(e) => setChUrl(e.target.value)}
                placeholder="https://..."
                className="min-h-[42px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-3"
              />
              <input
                type="text"
                value={chNotes}
                onChange={(e) => setChNotes(e.target.value)}
                placeholder="Notes (optional)"
                className="min-h-[42px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-3"
              />
              <button
                type="submit"
                className="min-h-[42px] rounded-md bg-[var(--accent-color)] px-3 text-xs font-medium text-[var(--accent-contrast)] sm:col-span-1"
              >
                Save
              </button>
            </form>

            <div className="mt-4 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
              {state.studyChannels.map((ch) => (
                <div key={ch.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)]">{ch.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {ch.topic}
                      {ch.notes ? ` · ${ch.notes}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={ch.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <span>Open</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      aria-label={`Remove ${ch.name}`}
                      onClick={() => removeStudyChannel(ch.id)}
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Saved Study Links */}
          <section>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Saved Study Resource Library
            </h2>

            <form
              className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:grid-cols-12"
              onSubmit={(e) => {
                e.preventDefault();
                if (!linkTitle.trim() || !linkUrl.trim()) return;
                addStudyLink({
                  title: linkTitle.trim(),
                  category: linkCategory.trim() || 'Study',
                  kind: linkKind,
                  url: linkUrl.trim(),
                });
                setLinkTitle('');
                setLinkUrl('');
              }}
            >
              <input
                type="text"
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                placeholder="Resource title"
                className="min-h-[42px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-4"
              />
              <input
                type="text"
                value={linkCategory}
                onChange={(e) => setLinkCategory(e.target.value)}
                placeholder="Subject"
                className="min-h-[42px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-2"
              />
              <select
                value={linkKind}
                onChange={(e) => setLinkKind(e.target.value as StudyLink['kind'])}
                className="min-h-[42px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-2"
              >
                <option value="lecture">Lecture</option>
                <option value="video">Video</option>
                <option value="article">Article</option>
                <option value="notes">Notes</option>
              </select>
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://..."
                className="min-h-[42px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-3"
              />
              <button
                type="submit"
                className="min-h-[42px] rounded-md bg-[var(--accent-color)] px-3 text-xs font-medium text-[var(--accent-contrast)] sm:col-span-1"
              >
                Save
              </button>
            </form>

            <div className="mt-4 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
              {state.studyLinks.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {item.category} · {item.kind}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <span>Open</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      aria-label={`Remove ${item.title}`}
                      onClick={() => removeStudyLink(item.id)}
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
