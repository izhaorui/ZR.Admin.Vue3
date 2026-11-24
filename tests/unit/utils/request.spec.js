import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const instance = vi.hoisted(() => ({
  interceptors: {
    request: { use: vi.fn() },
    response: { use: vi.fn() }
  }
}))

vi.mock('axios', () => {
  const axiosFn = vi.fn()
  axiosFn.create = vi.fn(() => instance)
  axiosFn.defaults = { headers: {} }
  return { default: axiosFn }
})

vi.mock('element-plus', () => ({
  ElMessage: vi.fn(),
  ElLoading: { service: vi.fn(() => ({ close: vi.fn() })) },
  ElNotification: vi.fn(() => ({ close: vi.fn() })),
  ElMessageBox: { confirm: vi.fn(() => Promise.resolve()) }
}))

vi.mock('file-saver', () => ({ saveAs: vi.fn() }))
vi.mock('@/utils/auth', () => ({ getToken: vi.fn(() => '') }))
vi.mock('@/utils/ruoyi', () => ({
  blobValidate: vi.fn(() => true),
  delEmptyQueryNodes: vi.fn((data) => data)
}))
vi.mock('@/store/modules/user', () => ({
  default: () => ({ userId: 1, userName: 'admin', tenantId: '', refreshToken: vi.fn(), fedLogOut: vi.fn(() => Promise.resolve()) })
}))
vi.mock('@/store/modules/app', () => ({ default: () => ({ lang: 'zh-cn' }) }))

let requestErrorHandler
let responseSuccessHandler
let responseErrorHandler

beforeAll(async () => {
  await import('@/utils/request')
  requestErrorHandler = instance.interceptors.request.use.mock.calls[0][1]
  ;[responseSuccessHandler, responseErrorHandler] = instance.interceptors.response.use.mock.calls[0]
})

describe('request 拦截器', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  describe('请求拦截器错误分支', () => {
    it('会把错误原样返回给调用方，而不是吞掉错误', async () => {
      const error = new Error('request setup failed')

      await expect(requestErrorHandler(error)).rejects.toBe(error)
    })
  })

  describe('响应拦截器成功分支', () => {
    it('HTTP 状态非 200 时以 network error 拒绝，而不是返回 undefined', async () => {
      await expect(responseSuccessHandler({ status: 500, data: {}, headers: {}, request: {} })).rejects.toBe('network error')
    })

    it('业务 code 为 200 时返回 res.data', async () => {
      const data = { code: 200, msg: 'ok', data: { id: 1 } }

      const result = await responseSuccessHandler({ status: 200, data, headers: {}, request: {} })

      expect(result).toEqual(data)
    })

    it('业务 code 为 203（双因子）时原样返回，不视为错误', async () => {
      const data = { code: 203, msg: 'mfa', data: 'token' }

      const result = await responseSuccessHandler({ status: 200, data, headers: {}, request: {} })

      expect(result).toEqual(data)
    })

    it('其他业务 code 时以 res.data 拒绝', async () => {
      const data = { code: 500, msg: '服务器异常' }

      await expect(responseSuccessHandler({ status: 200, data, headers: {}, request: {} })).rejects.toEqual(data)
    })
  })

  describe('响应拦截器错误分支', () => {
    it('网络异常（无 response）时返回统一的错误对象', async () => {
      await expect(responseErrorHandler({ message: 'Network Error' })).rejects.toEqual({ code: 500, msg: '后端接口连接异常' })
    })

    it('超时时返回超时提示', async () => {
      await expect(responseErrorHandler({ message: 'timeout of 30000ms exceeded' })).rejects.toEqual({ code: 500, msg: '系统接口请求超时' })
    })
  })
})
