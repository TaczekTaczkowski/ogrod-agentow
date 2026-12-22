import { contextBridge, ipcRenderer } from 'electron'
import type { AppState, GardenApi } from '../shared/types'

// Jedyne, co ekran może zrobić poza sobą.
const api: GardenApi = {
  getState: () => ipcRenderer.invoke('garden:get'),
  onState: (listener) => {
    const handler = (_event: unknown, state: AppState) => listener(state)
    ipcRenderer.on('garden:state', handler)
    return () => ipcRenderer.off('garden:state', handler)
  },
  accounts: () => ipcRenderer.invoke('accounts:get'),
  connect: (id) => ipcRenderer.invoke('accounts:connect', id),
  createGarden: (name) => ipcRenderer.invoke('garden:create', name),
  addGarden: () => ipcRenderer.invoke('garden:add'),
  selectGarden: (path) => ipcRenderer.invoke('garden:select', path),
  removeGarden: (path) => ipcRenderer.invoke('garden:remove', path),
  send: (who, text) => ipcRenderer.invoke('garden:send', who, text),
  answer: (askId, allow) => ipcRenderer.invoke('garden:answer', askId, allow),
  stop: (who) => ipcRenderer.invoke('garden:stop', who),
  setSkill: (agent, skill, on) => ipcRenderer.invoke('garden:skill', agent, skill, on),
  plant: () => ipcRenderer.invoke('garden:plant'),
  refreshLimits: () => ipcRenderer.invoke('garden:limits'),
  searchRepos: (query) => ipcRenderer.invoke('galaxy:search', query),
  listOffers: (repo) => ipcRenderer.invoke('galaxy:offers', repo),
  addSkill: (repo, path) => ipcRenderer.invoke('galaxy:add', repo, path),
  removeSkill: (id) => ipcRenderer.invoke('galaxy:remove', id)
}

contextBridge.exposeInMainWorld('garden', api)
