// 画面全体を使う見本（AppShell など）を、単体のページとして描く（ドキュメントのページから iframe で読み込む）
import './site.css';
import { mountExample } from './examples.ts';

document.documentElement.classList.add('frame');
const app = document.getElementById('app')!;
void mountExample(app, app.dataset.example!);
