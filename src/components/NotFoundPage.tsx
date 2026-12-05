// The not-found page. GitHub Pages serves it for any unknown address.

import {Button} from '@astryxdesign/core/Button';
import {Actions, Page} from './Page';

export function NotFoundPage() {
  return (
    <Page
      label="Error 404"
      heading="Off the menu."
      lede="The page you were looking for is not here. It may have moved, or it may have never existed."
    >
      <Actions>
        <Button variant="primary" label="Back to home" href="/" />
        <Button label="See projects" href="/projects/" />
      </Actions>
    </Page>
  );
}
