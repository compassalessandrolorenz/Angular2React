import os
from app import create_app, db
from models.user import User
from user_service import hash_password

# Create app instance for proper context
app = create_app()

with app.app_context():
    # Check if database exists
    db_path = app.config['SQLALCHEMY_DATABASE_URI'].replace('sqlite:///', '')
    if not os.path.exists(db_path):
        print("Database 'app.db' does not exist yet.")
        print("Please run 'app.py' first to create the database and table.")
    else:
        try:
            # Test user credentials
            test_name = "Test User1"
            test_email = "test1@example.com"
            test_password = "TestPass123!"  # Meets all requirements: 8+ chars, uppercase, lowercase, number, special char
            
            # Check if user already exists
            existing_user = User.query.filter_by(email=test_email).first()
            if existing_user:
                print(f"User with email '{test_email}' already exists.")
                print(f"User ID: {existing_user.id}")
                print(f"Active: {existing_user.active}")
                
                # Activate if not already active
                if not existing_user.active:
                    existing_user.active = True
                    existing_user.activation_token = None
                    existing_user.token_expiration = None
                    db.session.commit()
                    print("User has been activated.")
                else:
                    print("User is already active.")
            else:
                # Create new test user
                new_user = User(
                    name=test_name,
                    email=test_email,
                    password=hash_password(test_password),
                    active=True,  # Immediately activate
                    activation_token=None,  # No token needed since already active
                    token_expiration=None  # No expiration needed
                )
                
                db.session.add(new_user)
                db.session.commit()
                
                print("✓ Test user created and activated successfully!")
                print(f"  Name: {new_user.name}")
                print(f"  Email: {new_user.email}")
                print(f"  Password: {test_password}")
                print(f"  User ID: {new_user.id}")
                print(f"  Active: {new_user.active}")
                print(f"  Created at: {new_user.created_at}")
                
        except Exception as e:
            print(f"An error occurred: {e}")
            print("The 'users' table may not exist yet.")
            print("Please run 'app.py' first.")