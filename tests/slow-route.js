import { check, sleep } from 'k6';
import http from 'k6/http';

export const options = {
  stages: [
    { duration: '30s', target: 5 },
    { duration: '5m', target: 5 },
    { duration: '30s', target: 0 },
  ],
};

export default function () {
  const res = http.get('http://localhost:8000/slow');
  check(res, { 'status was 200': (r) => r.status == 200 });
  sleep(1);
}
