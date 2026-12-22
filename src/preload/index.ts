import { contextBridge, ipcRenderer } from 'electron'
import type { AppState, GardenApi, Leap, OpenTarget } from '../shared/types'

// Jedyne, co ekran może zrobić poza sobą.
const api: GardenApi = {
  getState: () => ipcRenderer.invoke('garden:get'),
  onState: (listener) => {
    const handler = (_event: unknown, state: AppState) => listener(state)
    ipcRenderer.on('garden:state', handler)
    return () => ipcRenderer.off('garden:state', handler)
  },
  openLook: () => ipcRenderer.invoke('look:open'),
  lookImage: () => ipcRenderer.invoke('look:image'),
  lookReady: () => ipcRenderer.invoke('look:ready'),
  lookSend: (area, wish) => ipcRenderer.invoke('look:send', area, wish),
  lookClose: () => ipcRenderer.invoke('look:close'),
  onTalk: (listener) => {
    const handler = () => listener()
    ipcRenderer.on('pal:talk', handler)
    return () => ipcRenderer.off('pal:talk', handler)
  },
  openOffice: () => ipcRenderer.invoke('office:open'),
  officeReady: (x, y, scale) => ipcRenderer.invoke('office:ready', x, y, scale),
  onLanded: (listener) => {
    const handler = () => listener()
    ipcRenderer.on('office:landed', handler)
    return () => ipcRenderer.off('office:landed', handler)
  },
  onLeap: (listener) => {
    const handler = (_event: unknown, leap: Leap) => listener(leap)
    ipcRenderer.on('pal:leap', handler)
    return () => ipcRenderer.off('pal:leap', handler)
  },
  palLanded: () => ipcRenderer.invoke('pal:landed'),
  onShow: (listener) => {
    const handler = (_event: unknown, on: boolean) => listener(on)
    ipcRenderer.on('pal:show', handler)
    return () => ipcRenderer.off('pal:show', handler)
  },
  palGone: () => ipcRenderer.invoke('pal:gone'),
  checkGoogle: () => ipcRenderer.invoke('office:google'),
  checkMail: () => ipcRenderer.invoke('office:mail'),
  replyMail: (id, hint) => ipcRenderer.invoke('office:reply', id, hint),
  readMail: (id) => ipcRenderer.invoke('office:read', id),
  ignoreMail: (id) => ipcRenderer.invoke('office:ignore', id),
  findDocs: (what) => ipcRenderer.invoke('office:docs', what),
  openDoc: (link) => ipcRenderer.invoke('office:link', link),
  checkCalendar: (days) => ipcRenderer.invoke('office:calendar', days),
  addMeeting: (text) => ipcRenderer.invoke('office:meeting-add', text),
  changeMeeting: (id, wish, hint) => ipcRenderer.invoke('office:meeting', id, wish, hint ?? ''),
  accounts: () => ipcRenderer.invoke('accounts:get'),
  connect: (id) => ipcRenderer.invoke('accounts:connect', id),
  createGarden: (name) => ipcRenderer.invoke('garden:create', name),
  addGarden: () => ipcRenderer.invoke('garden:add'),
  selectGarden: (path) => ipcRenderer.invoke('garden:select', path),
  removeGarden: (path) => ipcRenderer.invoke('garden:remove', path),
  send: (who, text) => ipcRenderer.invoke('garden:send', who, text),
  answer: (askId, answer) => ipcRenderer.invoke('garden:answer', askId, answer),
  stop: (who) => ipcRenderer.invoke('garden:stop', who),
  setAutoAllow: (on) => ipcRenderer.invoke('auto:set', on),
  setGodMode: (mode) => ipcRenderer.invoke('god:mode', mode),
  readGit: () => ipcRenderer.invoke('git:read'),
  commit: (path, message) => ipcRenderer.invoke('git:commit', path, message),
  push: (path) => ipcRenderer.invoke('git:push', path),
  openRepo: (path) => ipcRenderer.invoke('git:open', path),
  setHelper: (on) => ipcRenderer.invoke('pal:show', on),
  palSolid: (on) => ipcRenderer.invoke('pal:solid', on),
  palMenu: () => ipcRenderer.invoke('pal:menu'),
  palWide: (on) => ipcRenderer.invoke('pal:wide', on),
  palPerch: (perch) => ipcRenderer.invoke('pal:perch', perch),
  setSizes: (sizes) => ipcRenderer.invoke('ui:sizes', sizes),
  openTalk: (who, draft) => ipcRenderer.invoke('talk:open', who, draft ?? ''),
  turnTalk: (who) => ipcRenderer.invoke('talk:turn', who),
  closeTalk: () => ipcRenderer.invoke('talk:close'),
  openApp: (target) => ipcRenderer.invoke('pal:open', target && { garden: target.garden, speaker: target.speaker }),
  setIcons: (icons) => ipcRenderer.invoke('notice:icons', icons),
  onNotice: (listener) => {
    const handler = (_event: unknown, notice: OpenTarget) => listener(notice)
    ipcRenderer.on('notice:open', handler)
    return () => ipcRenderer.off('notice:open', handler)
  },
  setSkill: (agent, skill, on) => ipcRenderer.invoke('garden:skill', agent, skill, on),
  plant: () => ipcRenderer.invoke('garden:plant'),
  refreshLimits: () => ipcRenderer.invoke('garden:limits'),
  searchRepos: (query) => ipcRenderer.invoke('galaxy:search', query),
  listOffers: (repo) => ipcRenderer.invoke('galaxy:offers', repo),
  addSkill: (repo, path) => ipcRenderer.invoke('galaxy:add', repo, path),
  removeSkill: (id) => ipcRenderer.invoke('galaxy:remove', id)
}

contextBridge.exposeInMainWorld('garden', api)
