import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import { describe, expect, it } from 'vitest'
import App from './App.vue'

describe('App', () => {
  it('menampilkan nama produk dan tombol utama', () => {
    const w = mount(App, { global: { plugins: [PrimeVue] } })
    expect(w.text()).toContain('Arsipin')
    expect(w.find('button').text()).toBe('Surat')
  })
})
