// Fake nomeado do navigator.geolocation: sempre falha com o código dado (1 negado, 2 indisponível).
export class FakeGeolocation {
  private readonly codigo: number

  constructor(codigo: number) {
    this.codigo = codigo
  }

  getCurrentPosition(_resolver: PositionCallback, rejeitar: PositionErrorCallback): void {
    rejeitar({ code: this.codigo } as GeolocationPositionError)
  }
}
