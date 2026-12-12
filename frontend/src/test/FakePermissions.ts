/**
 * Fake nomeado do navigator.permissions: a permissão fica no estado dado até `mudarPara`.
 *
 * Exemplo: `vi.stubGlobal('navigator', { permissions: new FakePermissions('prompt') })`
 */
export class FakePermissions {
  private readonly status: EventTarget & { state: PermissionState }

  constructor(estado: PermissionState) {
    this.status = Object.assign(new EventTarget(), { state: estado })
  }

  query(): Promise<PermissionStatus> {
    return Promise.resolve(this.status as PermissionStatus)
  }

  mudarPara(estado: PermissionState): void {
    this.status.state = estado
    this.status.dispatchEvent(new Event('change'))
  }
}
