import { screenOpened, logout } from '../store/session-slice';
import { useAppDispatch, useAppSelector } from '../store/store';
import { Logo } from './Logo';

const LINK = 'min-h-11 rounded-full px-3 text-sm font-medium underline-offset-4 hover:underline';

export const StoreHeader = () => {
  const dispatch = useAppDispatch();
  const { account, status, screen } = useAppSelector(({ session }) => session);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between lg:h-20">
      <Logo />
      {status === 'ready' && (
        <nav aria-label="Cuenta" className="-mr-3 flex">
          {account ? (
            <>
              <button
                type="button"
                className={LINK}
                onClick={() =>
                  dispatch(screenOpened(screen === 'purchases' ? 'store' : 'purchases'))
                }
              >
                {screen === 'purchases' ? 'Ir a la tienda' : 'Mis compras'}
              </button>
              <button type="button" className={LINK} onClick={() => void dispatch(logout())}>
                Salir
              </button>
            </>
          ) : (
            <button type="button" className={LINK} onClick={() => dispatch(screenOpened('login'))}>
              Ingresar
            </button>
          )}
        </nav>
      )}
    </header>
  );
};
