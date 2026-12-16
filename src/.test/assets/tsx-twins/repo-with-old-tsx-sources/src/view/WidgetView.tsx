import { getWidget } from '../logic/getWidget';

export const WidgetView = () => <div>{getWidget().name}</div>;
