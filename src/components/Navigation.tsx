import { eventConfig, navItems } from '../config/event';
import { StaggeredMenu } from './reactbits/StaggeredMenu';

export function Navigation() {
  return (
    <header className="site-nav">
      <a className="wordmark" href="#top" aria-label="SANKALP 2.0 home">
        <span className="wordmark__mark" aria-hidden="true">S/</span>
        <span>{eventConfig.name}<small>— {eventConfig.year}</small></span>
      </a>
      <div className="site-menu"><StaggeredMenu position="right" colors={['#20211f', '#353633', '#c6f04c']} items={[...navItems.map((item) => ({ label: item.label, link: item.href, ariaLabel: item.label })), { label: 'Register', link: '#register', ariaLabel: 'Register now' }] as any} displaySocials={false} displayItemNumbering={false} isFixed={false} menuButtonColor="#20211f" openMenuButtonColor="#eeeae2" accentColor="#c6f04c" className="nav-menu-source" onMenuOpen={undefined} onMenuClose={undefined} /></div>
    </header>
  );
}
