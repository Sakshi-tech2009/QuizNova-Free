import {createRoot} from 'react-dom/client';
import {BrowserRouter,useLocation} from 'react-router-dom';
import {QuizNova} from '../components/quiznova';
import './styles.css';
function App(){const {pathname}=useLocation();return <QuizNova path={pathname.split('/').filter(Boolean)}/>}
createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>);
