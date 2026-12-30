import { describe, it, expect } from 'vitest';
import { LOGIN_TEMPLATE, parseLoginFile, updateLoginText } from './config.ts';

describe('parseLoginFile', () => {
  it('reads key=value lines (BOM, CRLF, = in password)', () => {
    expect(parseLoginFile(String.fromCharCode(0xfeff) + '아이디=abc\r\n비밀번호= p=w! \r\n')).toEqual({
      아이디: 'abc',
      비밀번호: 'p=w!',
    });
  });

  it('treats the blank template as empty', () => {
    expect(parseLoginFile(LOGIN_TEMPLATE)).toEqual({});
  });

  it('keeps each site and the Google account separate', () => {
    const text = [
      '아이디=a',
      '비밀번호=pa',
      '공유대학아이디=b',
      '공유대학비밀번호=pb',
      '# 주석=무시',
      '구글계정=me@gmail.com',
      '구글앱비밀번호=abcd efgh',
    ].join('\n');
    expect(parseLoginFile(text)).toEqual({
      아이디: 'a',
      비밀번호: 'pa',
      공유대학아이디: 'b',
      공유대학비밀번호: 'pb',
      구글계정: 'me@gmail.com',
      구글앱비밀번호: 'abcd efgh',
    });
  });
});

describe('updateLoginText', () => {
  it('주석과 다른 칸은 두고 지정한 키만 바꾼다', () => {
    const next = updateLoginText(LOGIN_TEMPLATE, { 아이디: 'a1', 비밀번호: 'p=w\nx' });
    expect(parseLoginFile(next)).toEqual({ 아이디: 'a1', 비밀번호: 'p=wx' });
    expect(next.split('\r\n')[0]).toBe(LOGIN_TEMPLATE.split('\r\n')[0]);
    expect(parseLoginFile(updateLoginText(next, { 구글계정: 'g@x.com' }))['아이디']).toBe('a1');
  });
  it('없는 키는 덧붙인다', () => {
    expect(parseLoginFile(updateLoginText('\uFEFF# c', { 아이디: 'z' }))).toEqual({ 아이디: 'z' });
  });
});
