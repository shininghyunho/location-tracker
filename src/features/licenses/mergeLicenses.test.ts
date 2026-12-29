import { expect, it } from 'vitest';
import { mergeLicenses } from './loadLicenses';

const web = [
  { name: 'react', version: '18.3.1', identifier: 'MIT', text: 'React' },
  { name: '@capacitor/app', version: '8.1.1', identifier: 'MIT', text: 'Capacitor' },
];

it('안드로이드 목록의 번호를 전문으로 바꾸고, 양쪽에 있는 라이브러리는 한 번만 이름순으로 보여 준다', () => {
  const android = {
    libraries: [
      { name: '@capacitor/app', version: '8.1.1', license: 'MIT', text: 0 },
      { name: 'androidx.core:core', version: '1.17.0', license: 'Apache-2.0', text: 1 },
    ],
    texts: ['Capacitor', 'Apache'],
  };
  expect(mergeLicenses(web, android).map((l) => [l.name, l.license, l.text])).toEqual([
    ['@capacitor/app', 'MIT', 'Capacitor'],
    ['androidx.core:core', 'Apache-2.0', 'Apache'],
    ['react', 'MIT', 'React'],
  ]);
});

it('이름이 같아도 전문이 다른 안드로이드 항목은 모두 남긴다', () => {
  const android = {
    libraries: [
      { name: 'Tink', version: '', license: '', text: 0 },
      { name: 'Tink', version: '', license: '', text: 1 },
    ],
    texts: ['가', '나'],
  };
  expect(mergeLicenses([], android).map((l) => l.text)).toEqual(['가', '나']);
});
