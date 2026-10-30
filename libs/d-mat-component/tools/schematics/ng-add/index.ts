import { Rule, SchematicContext, Tree, chain } from '@angular-devkit/schematics';
import { NodePackageInstallTask } from '@angular-devkit/schematics/tasks';
import { addPackageJsonDependency, NodeDependencyType } from '@schematics/angular/utility/dependencies';

interface NgAddOptions {
  project?: string;
  installDateFns?: boolean;
  installMammoth?: boolean;
  installNgxDocViewer?: boolean;
  installLibphonenumber?: boolean;
  installDatetimePicker?: boolean;
  installXlsxResolver?: boolean;
  installFileSaver?: boolean;
}

function addPackageJsonDependencies(options: NgAddOptions): Rule {
  return (host: Tree) => {
    // The required dependencies needed to be installed
    addPackageJsonDependency(host, {
      type: NodeDependencyType.Default,
      name: '@angular/material',
      version: '^19.2.7',
      overwrite: false
    });

    addPackageJsonDependency(host, {
      type: NodeDependencyType.Default,
      name: '@angular/animations',
      version: '^19.2.4',
      overwrite: false
    });

    // Asking user to install the optional packages
    if (options.installDateFns) {
      addPackageJsonDependency(host, {
        type: NodeDependencyType.Default,
        name: 'date-fns',
        version: '^4.1.0',
        overwrite: false
      });
    }

    if (options.installMammoth) {
      addPackageJsonDependency(host, {
        type: NodeDependencyType.Default,
        name: 'mammoth',
        version: '^1.9.0',
        overwrite: false
      });
    }

    if (options.installNgxDocViewer) {
      addPackageJsonDependency(host, {
        type: NodeDependencyType.Default,
        name: 'ngx-doc-viewer',
        version: '^15.0.1',
        overwrite: false
      });
    }

    if (options.installLibphonenumber) {
      addPackageJsonDependency(host, {
        type: NodeDependencyType.Default,
        name: 'libphonenumber-js',
        version: '^1.12.6',
        overwrite: false
      });
    }

    if (options.installDatetimePicker) {
      addPackageJsonDependency(host, {
        type: NodeDependencyType.Default,
        name: '@danielmoncada/angular-datetime-picker',
        version: '^19.1.1',
        overwrite: false
      });
    }

    if (options.installXlsxResolver) {
      addPackageJsonDependency(host, {
        type: NodeDependencyType.Default,
        name: 'xlsx-js-style',
        version: '^1.2.0',
        overwrite: false
      });
    }

    if (options.installFileSaver) {
      addPackageJsonDependency(host, {
        type: NodeDependencyType.Default,
        name: 'file-saver',
        version: '^2.0.5',
        overwrite: false
      });
    }

    return host;
  };
}

function installDependencies(): Rule {
  return (host: Tree, context: SchematicContext) => {
    context.addTask(new NodePackageInstallTask());
    return host;
  };
}

function addStylesToScss(): Rule {
  return (host: Tree) => {
    const filePath = 'src/styles.scss';
    if (host.exists(filePath)) {
      const content = host.read(filePath)?.toString();
      const newContent = content + '\n@use \'@duycaotu/d-mat-component/styles/styles.css\';';
      host.overwrite(filePath, newContent);
    }
    return host;
  };
}

function updateAngularJson(options: NgAddOptions): Rule {
  return (host: Tree) => {
    const angularJsonPath = 'angular.json';
    const config = JSON.parse(host.read(angularJsonPath)?.toString() || '{}');
    const projectName = options.project || Object.keys(config.projects)[0];
    const project = config.projects[projectName];

    if (project) {
      // Add to assets
      const assetsArray = project.architect.build.options.assets || [];
      assetsArray.push({
        glob: '**/*',
        input: 'node_modules/@duycaotu/d-mat-component/public',
        output: './'
      });
      project.architect.build.options.assets = assetsArray;
    }

    host.overwrite(angularJsonPath, JSON.stringify(config, null, 2));
    return host;
  };
}

export function ngAdd(options: NgAddOptions): Rule {
  return chain([
    addPackageJsonDependencies(options),
    installDependencies(),
    addStylesToScss(),
    updateAngularJson(options),
  ]);
}