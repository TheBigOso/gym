/**
 * The Developer panel's own record (screen 12, GYM-43, GYM-77, GYM-184, GYM-185).
 * It keeps the chat, the Add a ticket form, the recent tickets and who has developer status
 * while the person moves between screens, and resets on reload, like the rest of the stand-in.
 * Everything here is local stand-in data: it creates no GitHub issue and calls no server.
 * The server functions (GYM-43.1, GYM-43.3) replace it, and they, not this file, decide who may do what.
 * On the web a test can open the panel as a developer who is not the owner with ?owner=0.
 */

import { Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

import { draftFor, type Draft } from './draft';
import {
  standInDevelopers,
  standInFriends,
  standInNextNumber,
  standInTickets,
  type Developer,
  type Ticket,
  type TicketKind,
} from './stand-in';

export type ChatEntry = {
  id: number;
  message: string;
  draft: Draft;
  /** waiting: Approve and Edit first show. created: Approve was pressed. moved: Edit first was pressed. */
  state: 'waiting' | 'created' | 'moved';
  /** The GYM number made by Approve. */
  created?: string;
};

export type TicketForm = {
  title: string;
  description: string;
  kind: TicketKind;
  attachScreen: boolean;
};

export type DeveloperPanel = {
  chat: ChatEntry[];
  chatText: string;
  form: TicketForm;
  /** The line under Create ticket: the empty title message, or the confirmation. */
  formMessage: { tone: 'error' | 'done'; text: string } | null;
  tickets: Ticket[];
  nextNumber: number;
  developers: Developer[];
  friends: string[];
  friendsOpen: boolean;
  /** Stand-in for "the signed-in account is the owner". Only the owner gives and removes status (GYM-185). */
  ownerView: boolean;
};

const emptyForm: TicketForm = { title: '', description: '', kind: 'Bug', attachScreen: true };

function startingPanel(): DeveloperPanel {
  let ownerView = true;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (new URLSearchParams(window.location.search).get('owner') === '0') ownerView = false;
  }
  return {
    chat: [],
    chatText: '',
    form: emptyForm,
    formMessage: null,
    tickets: standInTickets,
    nextNumber: standInNextNumber,
    developers: standInDevelopers,
    friends: standInFriends,
    friendsOpen: false,
    ownerView,
  };
}

let current: DeveloperPanel = startingPanel();
const listeners = new Set<() => void>();

function set(change: Partial<DeveloperPanel>) {
  current = { ...current, ...change };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDeveloperPanel(): DeveloperPanel {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current
  );
}

/** Adds a ticket at the top of Recent tickets and hands out the next number. */
function addTicket(ticket: Omit<Ticket, 'number' | 'status'>): string {
  const number = `GYM-${current.nextNumber}`;
  const developers = current.ownerView
    ? current.developers.map((person) =>
        person.owner ? { ...person, ticketsSent: person.ticketsSent + 1 } : person
      )
    : current.developers;
  set({
    tickets: [{ ...ticket, number, status: 'Open' }, ...current.tickets],
    nextNumber: current.nextNumber + 1,
    developers,
  });
  return number;
}

export function setChatText(chatText: string) {
  set({ chatText });
}

/** Sends the message in the box. An empty box or only spaces sends nothing. */
export function sendMessage(): boolean {
  const message = current.chatText.trim();
  if (message === '') return false;
  const id = (current.chat[current.chat.length - 1]?.id ?? 0) + 1;
  set({
    chat: [...current.chat, { id, message, draft: draftFor(message), state: 'waiting' }],
    chatText: '',
  });
  return true;
}

/** Approve: creates the drafted ticket once. A second press does nothing. */
export function approveDraft(id: number) {
  const entry = current.chat.find((item) => item.id === id);
  if (!entry || entry.state !== 'waiting') return;
  const number = addTicket({ title: entry.draft.title, description: entry.draft.description });
  set({
    chat: current.chat.map((item) => (item.id === id ? { ...item, state: 'created', created: number } : item)),
  });
}

/**
 * Edit first: the draft's title goes into Title and its description into "What should happen?" (GYM-184).
 * Text already in the form is replaced, and the draft's kind is copied too (Ryan, 2026-12-07).
 * Nothing is created until Create ticket.
 */
export function editDraftFirst(id: number) {
  const entry = current.chat.find((item) => item.id === id);
  if (!entry || entry.state !== 'waiting') return;
  set({
    form: { ...current.form, title: entry.draft.title, description: entry.draft.description, kind: entry.draft.kind },
    formMessage: null,
    chat: current.chat.map((item) => (item.id === id ? { ...item, state: 'moved' } : item)),
  });
}

export function setForm(change: Partial<TicketForm>) {
  set({ form: { ...current.form, ...change }, formMessage: null });
}

/**
 * Create ticket: refuses an empty title, otherwise adds the ticket, confirms it and clears the form.
 * `cameFrom` is the screen the developer came from, sent only while the switch is on.
 */
export function createTicket(cameFrom: string) {
  const { title, description, kind, attachScreen } = current.form;
  if (title.trim() === '') {
    // A second press right after a create finds the form empty: keep the "Created" message.
    if (current.formMessage?.tone !== 'error' && current.formMessage) return;
    set({ formMessage: { tone: 'error', text: 'Give the ticket a title first.' } });
    return;
  }
  const attachedScreen = attachScreen ? cameFrom : null;
  const number = addTicket({ title: title.trim(), description: description.trim(), kind, attachedScreen });
  set({
    form: emptyForm,
    formMessage: {
      tone: 'done',
      text: attachedScreen
        ? `Created ${number}. A screenshot of ${attachedScreen} is attached.`
        : `Created ${number}. No screen attached.`,
    },
  });
}

/** Owner only, and never the owner: removes developer status at once, back into the friend list. */
export function removeDeveloper(name: string) {
  if (!current.ownerView) return;
  const person = current.developers.find((item) => item.name === name);
  if (!person || person.owner) return;
  set({
    developers: current.developers.filter((item) => item.name !== name),
    friends: [...current.friends, name],
  });
}

/** Owner only: opens and closes the friend list under Give developer status. */
export function toggleFriends() {
  if (!current.ownerView) return;
  set({ friendsOpen: !current.friendsOpen });
}

/** Owner only: gives a friend developer status at once. */
export function giveDeveloper(name: string) {
  if (!current.ownerView || !current.friends.includes(name)) return;
  set({
    friends: current.friends.filter((item) => item !== name),
    developers: [...current.developers, { name, ticketsSent: 0 }],
  });
}

/** Stand-in switch: look at the panel as the owner or as another developer. */
export function setOwnerView(ownerView: boolean) {
  set({ ownerView, friendsOpen: ownerView ? current.friendsOpen : false });
}
