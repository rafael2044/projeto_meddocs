import { redirect } from 'next/navigation';

export default function Home() {
  // Assim que o utilizador aceder à raiz, é enviado para o login
  redirect('/login');
}