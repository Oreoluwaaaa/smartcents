import { render, screen } from '@testing-library/react';
import App from './App';

test('signed-out visitors can sign in or create an account', () => {
    render(<App />);
    expect(screen.getByRole('button', {name:'Sign in'})).toBeInTheDocument();
    expect(screen.getByRole('button', {name:'Create an account'})).toBeInTheDocument();
});
