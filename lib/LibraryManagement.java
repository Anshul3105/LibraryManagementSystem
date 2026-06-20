import java.sql.*;
import java.util.Scanner;

public class LibraryManagement {

    static Connection con = DBConnection.getConnection();
    static Scanner sc = new Scanner(System.in);

    // Add Book
    public static void addBook() {
        try {
            String query = "INSERT INTO Books(title,author,isbn,category,total_copies,available_copies) VALUES(?,?,?,?,?,?)";
            PreparedStatement ps = con.prepareStatement(query);

            System.out.print("Enter Title: ");
            ps.setString(1, sc.nextLine());

            System.out.print("Enter Author: ");
            ps.setString(2, sc.nextLine());

            System.out.print("Enter ISBN: ");
            ps.setString(3, sc.nextLine());

            System.out.print("Enter Category: ");
            ps.setString(4, sc.nextLine());

            System.out.print("Enter Total Copies: ");
            int copies = sc.nextInt();

            ps.setInt(5, copies);
            ps.setInt(6, copies);

            ps.executeUpdate();
            System.out.println("Book Added Successfully!");

            sc.nextLine();

        } catch(Exception e) {
            e.printStackTrace();
        }
    }

    // Add Member
    public static void addMember() {
        try {
            String query = "INSERT INTO Members(name,email,phone) VALUES(?,?,?)";
            PreparedStatement ps = con.prepareStatement(query);

            System.out.print("Enter Name: ");
            ps.setString(1, sc.nextLine());

            System.out.print("Enter Email: ");
            ps.setString(2, sc.nextLine());

            System.out.print("Enter Phone: ");
            ps.setString(3, sc.nextLine());

            ps.executeUpdate();

            System.out.println("Member Added!");

        } catch(Exception e) {
            e.printStackTrace();
        }
    }

    // View Books
    public static void viewBooks() {
        try {
            Statement stmt = con.createStatement();
            ResultSet rs = stmt.executeQuery("SELECT * FROM Books ORDER BY title ASC");

            while(rs.next()) {
                System.out.println(
                    rs.getInt("book_id") + " | " +
                    rs.getString("title") + " | " +
                    rs.getString("author") + " | " +
                    rs.getInt("available_copies")
                );
            }

        } catch(Exception e) {
            e.printStackTrace();
        }
    }

    // Search Book
    public static void searchBook() {
        try {
            System.out.print("Enter Category: ");
            String category = sc.nextLine();

            String query = "SELECT * FROM Books WHERE category=?";
            PreparedStatement ps = con.prepareStatement(query);
            ps.setString(1, category);

            ResultSet rs = ps.executeQuery();

            while(rs.next()) {
                System.out.println(
                    rs.getString("title") + " - " +
                    rs.getString("author")
                );
            }

        } catch(Exception e) {
            e.printStackTrace();
        }
    }

    // Issue Book
    public static void issueBook() {
        try {
            con.setAutoCommit(false);

            System.out.print("Enter Member ID: ");
            int memberId = sc.nextInt();

            System.out.print("Enter Book ID: ");
            int bookId = sc.nextInt();

            Statement stmt = con.createStatement();
            ResultSet rs = stmt.executeQuery(
                "SELECT available_copies FROM Books WHERE book_id=" + bookId
            );

            if(rs.next() && rs.getInt(1) > 0) {

                PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO Transactions(member_id,book_id,issue_date,status) VALUES(?,?,CURDATE(),'ISSUED')"
                );

                ps.setInt(1, memberId);
                ps.setInt(2, bookId);
                ps.executeUpdate();

                stmt.executeUpdate(
                    "UPDATE Books SET available_copies=available_copies-1 WHERE book_id=" + bookId
                );

                con.commit();
                System.out.println("Book Issued!");

            } else {
                System.out.println("Book Not Available!");
            }

            con.setAutoCommit(true);

        } catch(Exception e) {
            try {
                con.rollback();
            } catch(Exception ex) {}
            e.printStackTrace();
        }
    }

    // Return Book
    public static void returnBook() {
        try {
            System.out.print("Enter Transaction ID: ");
            int transactionId = sc.nextInt();

            Statement stmt = con.createStatement();

            ResultSet rs = stmt.executeQuery(
                "SELECT book_id, DATEDIFF(CURDATE(), issue_date) FROM Transactions WHERE transaction_id=" + transactionId
            );

            if(rs.next()) {
                int bookId = rs.getInt(1);
                int days = rs.getInt(2);

                double fine = 0;
                if(days > 7) {
                    fine = (days - 7) * 5;
                }

                stmt.executeUpdate(
                    "UPDATE Transactions SET return_date=CURDATE(), status='RETURNED', fine=" + fine +
                    " WHERE transaction_id=" + transactionId
                );

                stmt.executeUpdate(
                    "UPDATE Books SET available_copies=available_copies+1 WHERE book_id=" + bookId
                );

                System.out.println("Book Returned!");
                System.out.println("Fine: ₹" + fine);
            }

        } catch(Exception e) {
            e.printStackTrace();
        }
    }

    // View Issued Books (JOIN)
    public static void viewIssuedBooks() {
        try {
            Statement stmt = con.createStatement();

            String query =
                "SELECT m.name, b.title, t.issue_date " +
                "FROM Transactions t " +
                "JOIN Members m ON t.member_id=m.member_id " +
                "JOIN Books b ON t.book_id=b.book_id";

            ResultSet rs = stmt.executeQuery(query);

            while(rs.next()) {
                System.out.println(
                    rs.getString(1) + " | " +
                    rs.getString(2) + " | " +
                    rs.getDate(3)
                );
            }

        } catch(Exception e) {
            e.printStackTrace();
        }
    }

    // Delete Member
    public static void deleteMember() {
        try {
            System.out.print("Enter Member ID: ");
            int id = sc.nextInt();

            PreparedStatement ps = con.prepareStatement(
                "DELETE FROM Members WHERE member_id=?"
            );

            ps.setInt(1, id);
            ps.executeUpdate();

            System.out.println("Member Deleted!");

        } catch(Exception e) {
            e.printStackTrace();
        }
    }

    // Statistics
    public static void bookStats() {
        try {
            Statement stmt = con.createStatement();

            ResultSet rs = stmt.executeQuery(
                "SELECT category, COUNT(*) FROM Books GROUP BY category HAVING COUNT(*) > 0"
            );

            while(rs.next()) {
                System.out.println(
                    rs.getString(1) + " : " + rs.getInt(2)
                );
            }

        } catch(Exception e) {
            e.printStackTrace();
        }
    }

    // Ranking (Window Function)
    public static void mostBorrowedBooks() {
        try {
            Statement stmt = con.createStatement();

            String query =
                "SELECT book_id, COUNT(*) AS borrow_count, " +
                "RANK() OVER (ORDER BY COUNT(*) DESC) AS rank_no " +
                "FROM Transactions GROUP BY book_id";

            ResultSet rs = stmt.executeQuery(query);

            while(rs.next()) {
                System.out.println(
                    "Book ID: " + rs.getInt(1) +
                    " Borrowed: " + rs.getInt(2) +
                    " Rank: " + rs.getInt(3)
                );
            }

        } catch(Exception e) {
            e.printStackTrace();
        }
    }

    public static void main(String[] args) {

        while(true) {
            System.out.println("\n===== LIBRARY MANAGEMENT SYSTEM =====");
            System.out.println("1. Add Book");
            System.out.println("2. Add Member");
            System.out.println("3. View Books");
            System.out.println("4. Search Book");
            System.out.println("5. Issue Book");
            System.out.println("6. Return Book");
            System.out.println("7. View Issued Books");
            System.out.println("8. Delete Member");
            System.out.println("9. Book Statistics");
            System.out.println("10. Most Borrowed Books");
            System.out.println("11. Exit");

            int choice = sc.nextInt();
            sc.nextLine();

            switch(choice) {
                case 1: addBook(); break;
                case 2: addMember(); break;
                case 3: viewBooks(); break;
                case 4: searchBook(); break;
                case 5: issueBook(); break;
                case 6: returnBook(); break;
                case 7: viewIssuedBooks(); break;
                case 8: deleteMember(); break;
                case 9: bookStats(); break;
                case 10: mostBorrowedBooks(); break;
                case 11:
                    System.out.println("Exiting...");
                    System.exit(0);
                default:
                    System.out.println("Invalid Choice!");
            }
        }
    }
}