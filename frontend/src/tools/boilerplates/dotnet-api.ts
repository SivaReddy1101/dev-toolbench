import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-dotnet-api',
  name: 'ASP.NET Core Minimal API Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file .NET 8 minimal API starter (.csproj + Program.cs) with ZIP download.',
  keywords: ['boilerplate', 'starter', 'template', 'dotnet', 'csharp', 'c#', 'aspnet', 'api'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'dotnet-api' }) };
  },
};

export default tool;
