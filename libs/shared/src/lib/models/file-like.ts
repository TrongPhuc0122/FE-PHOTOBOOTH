export class FileLike {
  isServerSide = true;
  constructor(public name: string, public type: string, public url: string) {}
}
